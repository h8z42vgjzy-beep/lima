// A case captures its scope once. Subsequent messages are never added to an old case.
// Several cases can protect the same file. No second copy is needed on a full disk.
export function createModeration({db,one,all,run,transact,fileSize,eraseFile}) {
  db.exec(`CREATE TABLE IF NOT EXISTS case_evidence(
     report_id INTEGER PRIMARY KEY REFERENCES reports(id) ON DELETE CASCADE,
     owner_id INTEGER, detail TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS case_files(
     report_id INTEGER NOT NULL REFERENCES case_evidence(report_id) ON DELETE CASCADE,
     media_id INTEGER NOT NULL REFERENCES media(id), PRIMARY KEY(report_id,media_id));
   CREATE INDEX IF NOT EXISTS media_cases ON case_files(media_id);
   CREATE INDEX IF NOT EXISTS pending_reports ON reports(status,created);
   CREATE INDEX IF NOT EXISTS media_by_post ON media(post_id);
   CREATE INDEX IF NOT EXISTS media_by_chat ON media(request_id);
   CREATE INDEX IF NOT EXISTS messages_by_chat ON messages(request_id,id);
   CREATE TRIGGER IF NOT EXISTS release_evidence AFTER UPDATE OF status ON reports
     WHEN NEW.status!='open' BEGIN
       DELETE FROM case_evidence WHERE report_id=NEW.id;
     END;`);
  if(!all('PRAGMA table_info(media)').some(c=>c.name==='purged'))
    db.exec('ALTER TABLE media ADD COLUMN purged INTEGER NOT NULL DEFAULT 0');

  // Version 13 could leave a case with just a literal photo marker. Recover
  // only within the original conversation, never from a naked number in text.
  db.exec('CREATE TABLE IF NOT EXISTS evidence_upgrades(id INTEGER PRIMARY KEY)');
  const legacyMarker=body=>{
    const id=Number(/^\[Foto:(\d+)\]$/.exec(body)?.[1]);
    return Number.isSafeInteger(id)&&id>0?id:null;
  };
  const pending=()=>all("SELECT * FROM reports WHERE status='open'");
  function pin(report, file) {
    if(!file)return;
    if(file.purged){
      const bytes=fileSize(file.file_name);
      if(bytes)run('UPDATE media SET purged=0,bytes=? WHERE id=?',bytes,file.id);
    }
    run('INSERT OR IGNORE INTO case_files(report_id,media_id) VALUES(?,?)',report,file.id);
  }
  function repair(r,detail) {
    const attach=(where,...args)=>{
      for(const m of all('SELECT * FROM media WHERE '+where,...args))pin(r.id,m);
    };
    if(r.target_type==='media'){
      attach('id=? AND created<=?',r.target_id,r.created);
    }else if(r.target_type==='post'||r.target_type==='comment'){
      const id=r.target_type==='post'?r.target_id:detail.content?.post_id;
      if(id)attach('post_id=? AND created<=?',id,r.created);
    }else if(r.target_type==='user'){
      for(const post of detail.posts||[])attach('post_id=? AND owner_id=? AND created<=?',post.id,r.target_id,r.created);
    }
    if(!['user','message'].includes(r.target_type))return;
    for(const msg of detail.conversation||[]){
      const marker=legacyMarker(msg.body);
      if(!msg.media_id&&!marker)continue;
      const mid=msg.media_id||marker;
      msg.photo=true;
      msg.body='';
      // After a reset the conversation itself has gone. The immutable case
      // and a link already made by the server remain the authority then.
      const existing=one(`SELECT m.* FROM media m JOIN case_files f ON f.media_id=m.id
        WHERE f.report_id=? AND m.id=? AND m.owner_id=? AND m.kind='image'`,r.id,mid,msg.sender);
      if(existing){msg.media_id=mid;pin(r.id,existing);continue;}
      msg.media_id=null;
      if(r.target_type==='message'&&msg.id!==r.target_id)continue;
      const chat=one('SELECT * FROM requests WHERE id=?',msg.request_id);
      if(!chat||![chat.sender,chat.receiver].includes(r.reporter)||![chat.sender,chat.receiver].includes(msg.sender))continue;
      if(r.target_type==='user'&&![chat.sender,chat.receiver].includes(r.target_id))continue;
      const file=one(`SELECT * FROM media WHERE id=? AND kind='image' AND owner_id=? AND request_id=?
        AND post_id IS NULL AND created<=?`,mid,msg.sender,msg.request_id,r.created);
      if(!file)continue;
      const current=one('SELECT media_id FROM messages WHERE id=? AND request_id=? AND sender=?',msg.id,msg.request_id,msg.sender);
      if(current?.media_id&&current.media_id!==mid)continue;
      if(!current?.media_id&&(!Number.isFinite(msg.created)||Math.abs(file.created-msg.created)>60000))continue;
      pin(r.id,file);
      msg.media_id=mid;
    }
  }
  function upgrade(){
    if(one('SELECT 1 FROM evidence_upgrades WHERE id=14'))return;
    run(`UPDATE messages AS msg SET media_id=(SELECT m.id FROM media m
      WHERE msg.body='[Foto:'||m.id||']' AND m.kind='image' AND m.post_id IS NULL
        AND m.owner_id=msg.sender AND m.request_id=msg.request_id AND abs(m.created-msg.created)<=60000)
      WHERE msg.media_id IS NULL AND msg.body LIKE '[Foto:%]'`);
    backfill(true);
    for(const report of pending()){
      const row=one('SELECT detail FROM case_evidence WHERE report_id=?',report.id);
      const detail=JSON.parse(row.detail);
      repair(report,detail);
      run('UPDATE case_evidence SET detail=? WHERE report_id=?',JSON.stringify(detail),report.id);
    }
    run('INSERT INTO evidence_upgrades VALUES(14)');
  }

  function capture(r,legacy=false) {
    const id=r.target_id;
    let owner=null,content=null,conversation=[],files=[],posts=[],document=null;
    const chatSQL=`SELECT m.id,m.request_id,m.sender,m.created,m.media_id,u.name,
      COALESCE(e.body,m.body) AS body FROM messages m JOIN users u ON u.id=m.sender
      LEFT JOIN message_deletion_evidence e ON e.message_id=m.id
      JOIN requests q ON q.id=m.request_id WHERE (m.deleted=0 OR e.message_id IS NOT NULL) AND `;
    const fileSQL='SELECT m.id FROM media m WHERE m.removed=0 AND ';
    switch(r.target_type) {
      case 'post':
      case 'comment': {
        content=r.target_type==='post'?
          one('SELECT id,body,title,category,user_id FROM posts WHERE id=?',id):
          one('SELECT id,body,user_id,post_id FROM comments WHERE id=?',id);
        owner=content?.user_id;
        if(content){
          const pid=content.post_id??id;
          files=all(fileSQL+'m.post_id=?',pid);
          document=one('SELECT id,original_name FROM documents WHERE post_id=?',pid)||null;
        }
        break;
      }
      case 'media':
        files=all(fileSQL+'m.id=?',id);
        owner=one('SELECT owner_id FROM media WHERE id=?',id)?.owner_id;
        break;
      case 'message':
        conversation=all(chatSQL+'m.id=?',id);
        owner=conversation[0]?.sender??one('SELECT sender FROM messages WHERE id=?',id)?.sender;
        if(conversation[0]?.media_id){
          const msg=conversation[0];
          files=all(fileSQL+"m.id=? AND m.request_id=? AND m.owner_id=? AND m.kind='image'",msg.media_id,msg.request_id,msg.sender);
        }
        break;
      case 'user': {
        owner=id;
        const both='((q.sender=? AND q.receiver=?) OR (q.sender=? AND q.receiver=?))';
        const pair=[id,r.reporter,r.reporter,id];
        // A previously uncaptured legacy report must not collect newer content.
        const until=legacy?r.created:Number.MAX_SAFE_INTEGER;
        conversation=all(chatSQL+both+' AND m.created<=? ORDER BY m.id',...pair,until);
        posts=all(`SELECT id,body,title,category FROM posts WHERE user_id=? AND space='feed' AND deleted=0 AND created<=? ORDER BY id DESC`,id,until);
        files=all(fileSQL+`m.created<=? AND (m.request_id IN (SELECT q.id FROM requests q WHERE ${both})
          OR m.post_id IN (SELECT id FROM posts WHERE user_id=? AND space='feed' AND deleted=0))`,until,...pair,id);
        break;
      }
    }
    for(const msg of conversation)if(msg.media_id){msg.body='';msg.photo=true;}
    const author=owner?one('SELECT name FROM users WHERE id=?',owner)?.name:null;
    run('INSERT INTO case_evidence VALUES(?,?,?)',r.id,owner??null,JSON.stringify({content,conversation,posts,document,author}));
    for(const f of files)run('INSERT INTO case_files VALUES(?,?)',r.id,f.id);
  }
  function backfill(legacy=false){
    for(const r of all(`SELECT * FROM reports WHERE status='open' AND id NOT IN (SELECT report_id FROM case_evidence)`))capture(r,legacy);
    // Import any still-available V12 text before retiring the time-based store.
    run('DELETE FROM message_deletion_evidence');
  }
  function get(report){
    let row=one('SELECT * FROM case_evidence WHERE report_id=?',report.id);
    if(!row){
      transact(()=>capture(report));
      row=one('SELECT * FROM case_evidence WHERE report_id=?',report.id);
    }
    const media=all('SELECT m.id,m.kind,m.created,m.file_name,m.purged FROM case_files f JOIN media m ON m.id=f.media_id WHERE f.report_id=?',report.id)
      .map(({file_name,purged,...m})=>{
        const available=!purged&&fileSize(file_name)>0;
        return {...m,available,url:available?`/api/admin/media?report=${report.id}&media=${m.id}`:null};
      });
    return {report,owner:row.owner_id,...JSON.parse(row.detail),media};
  }
  function file(report,media){
    return one(`SELECT m.* FROM media m JOIN case_files f ON m.id=f.media_id
      JOIN reports r ON f.report_id=r.id WHERE r.id=? AND r.status='open' AND m.purged=0 AND m.id=?`,report,media);
  }
  // Only unlink after commit. Failed unlinks stay queued across server restarts.
  function flush(){
    for(const m of all(`SELECT id,file_name FROM media WHERE removed=1 AND purged=0
      AND NOT EXISTS(SELECT 1 FROM case_files WHERE media_id=media.id)`)){
      try{eraseFile(m.file_name);}catch(e){if(e.code!=='ENOENT'){console.error('Datei noch nicht entfernt',m.id,e.code);continue;}}
      run("UPDATE media SET purged=1,original_name='',bytes=0 WHERE id=?",m.id);
    }
  }
  transact(()=>{upgrade();backfill();});
  flush();
  return {capture,backfill,get,file,flush};
}
