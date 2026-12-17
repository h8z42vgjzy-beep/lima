// Shared active timeline; new connections join only while the event is running.
export const RESET_DURATION_MS = 136000;
export const RESET_LEAD_MS = 3000;
export function createResetService({db,all,one,run,transact,now,storageInfo,moderation,ledger}) {
  const clients=new Set();
  db.exec(`CREATE TABLE IF NOT EXISTS content_resets(
    event_id INTEGER PRIMARY KEY REFERENCES reset_events(id), last_request INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS retired_ids(kind TEXT PRIMARY KEY,high INTEGER NOT NULL);`);
  function latest(request=null){
    const row=one('SELECT * FROM content_resets ORDER BY event_id DESC LIMIT 1');
    return row && (request===null||request<=row.last_request)?row.event_id:null;
  }
  function nextId(table) {
    // Ids from earlier generations must never point at another person's content.
    return Math.max(one(`SELECT MAX(id) AS high FROM ${table}`).high||0,
      one('SELECT high FROM retired_ids WHERE kind=?',table)?.high||0)+1;
  }
  function retire(table){
    run(`INSERT INTO retired_ids(kind,high) VALUES(?,?)
      ON CONFLICT(kind) DO UPDATE SET high=max(high,excluded.high)`,table,nextId(table)-1);
  }
  function assertWritable() {
    if(one('SELECT id FROM reset_events WHERE preview=0 AND ends>?',now()))
      throw [409,'Der Speicher wird gerade geleert. Bitte versuche es nach dem Film erneut.'];
  }
  function current(){
    const event=one('SELECT * FROM reset_events WHERE ends>? ORDER BY id DESC LIMIT 1',now());
    return event?{id:event.id,created:event.created,startAt:event.created+RESET_LEAD_MS,ends:event.ends,preview:!!event.preview,serverNow:now()}:null;
  }
  function publish(event){
    for(const client of clients)if(!client.destroyed&&!client.writableEnded)client.write(`event: feed-reset\ndata: ${JSON.stringify({...event,canClose:client.resetCanClose})}\n\n`);
  }
  function preview(){
    const running=current();if(running)return running;
    const created=now(),ends=created+RESET_LEAD_MS+RESET_DURATION_MS;
    const result=run('INSERT INTO reset_events(created,ends,preview) VALUES(?,?,1)',created,ends);
    const event={id:Number(result.lastInsertRowid),created,startAt:created+RESET_LEAD_MS,ends,preview:true,serverNow:created};
    publish(event);return event;
  }
  function stream(req,res,actor=null) {
    res.resetCanClose=!!actor?.is_admin&&String(actor.name).toLowerCase()==='lima';
    res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});
    res.write(`event: ready\ndata: ${JSON.stringify({serverNow:now(),reset:latest()})}\n\n`);
    clients.add(res);
    const active=current();if(active)res.write(`event: feed-reset\ndata: ${JSON.stringify({...active,canClose:res.resetCanClose})}\n\n`);
    const heartbeat=setInterval(()=>res.write(': keepalive\n\n'),15000);heartbeat.unref?.();
    res.on('close',()=>{clearInterval(heartbeat);clients.delete(res);});
  }
  const feed="SELECT id FROM posts WHERE space='feed'";
  const affected=`(request_id IS NOT NULL OR post_id IN (${feed}))`;
  function hasContent(){
    return one(`SELECT 1 FROM posts WHERE space='feed' LIMIT 1`)||
      one('SELECT 1 FROM messages LIMIT 1')||
      one(`SELECT 1 FROM media WHERE removed=0 AND ${affected} LIMIT 1`);
  }
  function purge(eventId){
    moderation.backfill();
    for(const table of ['posts','comments','messages'])retire(table);
    const matches=`(kind='post' AND target_id IN (${feed})) OR
       (kind='comment' AND target_id IN (SELECT id FROM comments WHERE post_id IN (${feed})))`;
    // Preserve the balance without keeping a history of who reacted to what.
    for(const row of all(`SELECT owner_id,SUM(CASE value WHEN 1 THEN 2 ELSE -5 END) AS total
      FROM reactions WHERE ${matches} GROUP BY owner_id`))
      if(row.total)ledger(row.owner_id,`reset:${eventId}:${row.owner_id}`,row.total,'Reaktionen vor dem Reset');
    run('DELETE FROM reactions WHERE '+matches);
    run(`DELETE FROM activity_notices WHERE type='messages' OR
      (type IN('reactions','replies') AND target IN (${feed}))`);
    for(const table of ['unlocks','photo_views'])
      run(`DELETE FROM ${table} WHERE media_id IN (SELECT id FROM media WHERE ${affected})`);
    // Detach media before the post cascade. Files held as evidence stay private.
    run(`UPDATE media SET removed=1,request_id=NULL,post_id=NULL,original_name='',opened_at=NULL
        WHERE ${affected}`);
    run('DELETE FROM messages');
    run(`DELETE FROM posts WHERE space='feed'`);
  }
  function check(lastUpload=null) {
    moderation.flush();
    const storage=storageInfo();
    if(storage.used<storage.total && (storage.available==null||storage.available>16*1024**2))return null;
    if(!hasContent())return null;
    const active=current();
    if(active){
      if(active.preview&&!deferred){
        deferred=setTimeout(()=>{deferred=null;try{check();}catch(e){console.error(e);}},Math.max(1,active.ends-now()+25));
        deferred.unref();
      }
      return null;
    }
    const created=now(),startAt=created+RESET_LEAD_MS,ends=startAt+RESET_DURATION_MS;
    const event=transact(()=>{
      const id=Number(run('INSERT INTO reset_events(created,ends) VALUES(?,?)',created,ends).lastInsertRowid);
      run('INSERT INTO content_resets VALUES(?,(SELECT COALESCE(MAX(id),0) FROM requests))',id);
      purge(id);
      // The upload that filled the store never reached its audience.
      if(lastUpload?.cost>0)ledger(lastUpload.uid,`reset-upload:${id}`,lastUpload.cost,'Foto beim Speicherreset erstattet');
      return {id,created,startAt,ends,preview:false,serverNow:now()};
    });
    publish(event);
    moderation.flush();
    return event;
  }
  let deferred=null;
  return {stream,check,preview,current,latest,assertWritable,nextId,retire};
}
