// A case captures its scope once. Subsequent messages are never added to an old case.
// Several cases can protect the same file. No second copy is needed on a full disk.
export function createModeration({db,one,all,run,transact,eraseFile}) {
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

  function capture(r) {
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
        if(conversation[0]?.media_id)files=all(fileSQL+'m.id=?',conversation[0].media_id);
        break;
      case 'user': {
        owner=id;
        const both='((q.sender=? AND q.receiver=?) OR (q.sender=? AND q.receiver=?))';
        const pair=[id,r.reporter,r.reporter,id];
        conversation=all(chatSQL+both+' ORDER BY m.id',...pair);
        posts=all(`SELECT id,body,title,category FROM posts WHERE user_id=? AND space='feed' AND deleted=0 ORDER BY id DESC`,id);
        files=all(fileSQL+`(m.request_id IN (SELECT q.id FROM requests q WHERE ${both})
          OR m.post_id IN (SELECT id FROM posts WHERE user_id=? AND space='feed' AND deleted=0))`,...pair,id);
        break;
      }
    }
    const author=owner?one('SELECT name FROM users WHERE id=?',owner)?.name:null;
    run('INSERT INTO case_evidence VALUES(?,?,?)',r.id,owner??null,JSON.stringify({content,conversation,posts,document,author}));
    for(const f of files)run('INSERT INTO case_files VALUES(?,?)',r.id,f.id);
  }
  function backfill(){
    for(const r of all(`SELECT * FROM reports WHERE status='open' AND id NOT IN (SELECT report_id FROM case_evidence)`))capture(r);
    // Import any still-available V12 text before retiring the time-based store.
    run('DELETE FROM message_deletion_evidence');
  }
  function get(report){
    let row=one('SELECT * FROM case_evidence WHERE report_id=?',report.id);
    if(!row){
      transact(()=>capture(report));
      row=one('SELECT * FROM case_evidence WHERE report_id=?',report.id);
    }
    const media=all('SELECT m.id,m.kind,m.created FROM case_files f JOIN media m ON m.id=f.media_id WHERE f.report_id=?',report.id)
      .map(m=>({...m,url:`/api/admin/media?report=${report.id}&media=${m.id}`}));
    return {report,owner:row.owner_id,...JSON.parse(row.detail),media};
  }
  function file(report,media){
    return one(`SELECT m.* FROM media m JOIN case_files f ON m.id=f.media_id
      JOIN reports r ON f.report_id=r.id WHERE r.id=? AND r.status='open' AND m.id=?`,report,media);
  }
  // Only unlink after commit. Failed unlinks stay queued across server restarts.
  function flush(){
    for(const m of all(`SELECT id,file_name FROM media WHERE removed=1 AND purged=0
      AND NOT EXISTS(SELECT 1 FROM case_files WHERE media_id=media.id)`)){
      try{eraseFile(m.file_name);}catch(e){if(e.code!=='ENOENT'){console.error('Datei noch nicht entfernt',m.id,e.code);continue;}}
      run("UPDATE media SET purged=1,original_name='',bytes=0 WHERE id=?",m.id);
    }
  }
  transact(backfill);
  flush();
  return {capture,backfill,get,file,flush};
}
