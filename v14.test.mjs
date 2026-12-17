import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {cpSync,readFileSync,unlinkSync} from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import {app,png,wave} from './test-support.mjs';

async function report(client,targetType,target){
  const r=await client.call('report',{targetType,target});
  assert.equal(r.status,201,JSON.stringify(r.data));
  return r.data.id;
}
async function view(admin,id){
  const r=await admin.call('admin/report?id='+id);
  assert.equal(r.status,200,JSON.stringify(r.data));
  return r.data;
}
async function restart(t,h){
  h.run("UPDATE users SET name='Alt'||id WHERE demo=0");
  const restored=await app(t,{seed:dir=>{
    h.run('VACUUM INTO ?',path.join(dir,'feindschaft.sqlite'));
    cpSync(path.join(h.dir,'media'),path.join(dir,'media'),{recursive:true});
  }});
  const admin=restored.client();admin.cookie=h.admin.cookie;
  return {restored,admin};
}
test('V14 / concurrent captionless photos, retry, rights and mandatory category',async t=>{
  const h=await app(t),{alice,bob}=h;
  const invalid=await alice.upload('upload-post',{body:'',category:''});
  assert.equal(invalid.status,400);assert.match(invalid.data.error,/Kategorie/);
  const rights=await alice.upload('upload-post',{body:'',rights:false});
  assert.equal(rights.status,400);assert.match(rights.data.error,/Rechte/);
  const first={body:'',uploadToken:randomUUID()};
  const [a,b,c]=await Promise.all([
    alice.upload('upload-post',first),bob.upload('upload-post',{body:''}),alice.upload('upload-post',first)
  ]);
  assert.deepEqual([a.status,b.status,c.status].sort(),[200,201,201]);
  assert.equal(a.data.id,c.data.id);
  assert.equal(h.one('SELECT body FROM posts WHERE id=?',a.data.id).body,'');
  assert.equal(await alice.balance(),950);assert.equal(await bob.balance(),950);
  assert.equal((await alice.raw('/media/'+a.data.mediaId)).status,200);
});
test('V14 / actual audio and MOV, no caption, video still needs a category',async t=>{
  const h=await app(t),{alice}=h;
  const fields={body:'',expectedPrice:0,category:''};
  const song=await alice.upload('upload-post',fields,wave(.4),'Musik.WAV');
  assert.equal(song.status,201,JSON.stringify(song.data));
  let bin=process.env.F_FFMPEG;
  if(!bin)try{bin=(await import('ffmpeg-static')).default;}catch{bin='ffmpeg';}
  const file=path.join(h.dir,'test.mov');
  execFileSync(bin,['-v','error','-f','lavfi','-i','color=c=blue:s=160x96:r=3','-t','1','-c:v','libx264','-y',file]);
  const video=readFileSync(file);
  const rejected=await alice.upload('upload-post',fields,video,'Film.MOV');
  assert.equal(rejected.status,400);assert.match(rejected.data.error,/Kategorie/);
  const clip=await alice.upload('upload-post',{body:'',expectedPrice:0},video,'Film.MOV');
  assert.equal(clip.status,201,JSON.stringify(clip.data));
  const res=await alice.raw('/media/'+clip.data.mediaId);
  assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/video\/mp4/);
  assert.equal(await alice.balance(),1000);
});
test('V14 / document without title or description, retrieval and Office format checks',async t=>{
  const h=await app(t),{alice,bob}=h;
  const send=(name,bytes)=>alice.upload('upload-extra',{space:'lernarchiv',title:'',body:''},bytes,name);
  const bad=await send('not-a-document.docx',png);assert.equal(bad.status,400);
  for(const [ext,entry]of [['docx','word/document.xml'],['pptx','ppt/presentation.xml'],['xlsx','xl/workbook.xml']]){
    const archive=new JSZip();
    archive.file('[Content_Types].xml','<Types/>');archive.file(entry,'<root/>');
    const bytes=await archive.generateAsync({type:'nodebuffer'});
    const saved=await send('Übung 3.'+ext,bytes);
    assert.equal(saved.status,201,JSON.stringify(saved.data));
    const row=h.one('SELECT p.title,d.id FROM documents d JOIN posts p ON p.id=d.post_id WHERE p.id=?',saved.data.id);
    assert.equal(row.title,'Übung 3');
    const res=await bob.raw('/api/document?id='+row.id);
    assert.equal(res.status,200);assert.match(res.headers.get('content-disposition'),/^attachment/);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),bytes);
    archive.file('word/vbaProject.bin','excluded');
    assert.equal((await send('macro.'+ext,await archive.generateAsync({type:'nodebuffer'}))).status,400);
  }
  assert.equal((await send('A.pdf',Buffer.from('%PDF-1.7\n%%EOF'))).status,201);
  assert.equal((await send('Leer.txt',Buffer.alloc(0))).status,413);
  assert.equal(await alice.balance(),1000);
});
test('V14 / report after the 20-second view, reset, no public URL or expiry, two decisions',async t=>{
  const h=await app(t),{alice,bob,admin,eve}=h;
  const request=await h.chat(alice,bob);
  const {data:{mediaId}}=await alice.upload('upload-chat',{request});
  const msg=h.one('SELECT id,body FROM messages WHERE media_id=?',mediaId);
  assert.equal(msg.body,'');
  const open=await bob.call('chat-photo-open',{media:mediaId});
  assert.equal(open.status,200);
  h.run('UPDATE photo_views SET expires=1 WHERE media_id=?',mediaId);
  assert.equal((await bob.raw(open.data.url)).status,410);
  const single=await report(bob,'message',msg.id),direct=await report(bob,'media',mediaId);
  const detail=await view(admin,single);
  assert.equal(detail.conversation[0].media_id,mediaId);
  assert.equal(detail.conversation[0].body,'');assert.equal(detail.conversation[0].photo,true);
  const file=detail.media[0];assert.equal(file.available,true);assert.equal(file.file_name,undefined);
  assert.equal((await eve.raw(file.url)).status,403);assert.equal((await bob.raw(file.url)).status,403);
  assert.equal((await admin.raw(file.url)).status,200);
  h.run('UPDATE reports SET created=1 WHERE id IN (?,?)',single,direct);
  const filler=await alice.upload();h.run('UPDATE media SET bytes=? WHERE id=?',1024**3-1-h.one('SELECT bytes FROM media WHERE id=?',mediaId).bytes,filler.data.mediaId);
  const trigger=await alice.upload();
  assert.ok(trigger.data.reset);
  h.run('UPDATE reset_events SET ends=0');
  assert.equal(h.one('SELECT count(*) n FROM messages').n,0);
  assert.equal((await alice.raw('/media/'+mediaId)).status,410);
  assert.equal((await admin.raw(file.url)).status,200);
  const other=(await view(admin,direct)).media[0].url;
  assert.equal((await admin.call('admin/action',{report:single,action:'keep'})).status,200);
  assert.equal((await admin.raw(file.url)).status,403);
  assert.equal((await admin.raw(other)).status,200);
  assert.equal((await admin.call('admin/action',{report:direct,action:'keep'})).status,200);
  assert.equal((await admin.raw(other)).status,403);
  assert.equal(h.one('SELECT purged FROM media WHERE id=?',mediaId).purged,1);
});
test('V14 / upgrade real V13-style message markers, distinguish missing bytes and wrong conversation',async t=>{
  const h=await app(t),{alice,bob,eve}=h;
  const request=await h.chat(alice,bob),other=await h.chat(alice,eve);
  const cases=[];
  for(const kind of ['saved','missing','wrong']){
    const {data:{mediaId}}=await alice.upload('upload-chat',{request});
    const msg=h.one('SELECT * FROM messages WHERE media_id=?',mediaId);
    const id=await report(bob,'message',msg.id);
    const legacy=(kind==='wrong'?(await alice.upload('upload-chat',{request:other})).data.mediaId:mediaId);
    const body=`[Foto:${legacy}]`;
    const detail=JSON.parse(h.one('SELECT detail FROM case_evidence WHERE report_id=?',id).detail);
    Object.assign(detail.conversation[0],{body,media_id:null});delete detail.conversation[0].photo;
    h.run('UPDATE messages SET body=?,media_id=NULL WHERE id=?',body,msg.id);
    h.run('UPDATE case_evidence SET detail=? WHERE report_id=?',JSON.stringify(detail),id);
    h.run('DELETE FROM case_files WHERE report_id=?',id);
    const name=h.one('SELECT file_name FROM media WHERE id=?',mediaId).file_name;
    if(kind==='missing')unlinkSync(path.join(h.dir,'media',name));
    h.run('UPDATE media SET removed=1,purged=1,bytes=0 WHERE id=?',mediaId);
    cases.push({kind,id,legacy});
  }
  h.run('DELETE FROM evidence_upgrades');
  const {admin,restored}=await restart(t,h);
  for(const {kind,id,legacy} of cases){
    const detail=await view(admin,id),message=detail.conversation[0];
    assert.equal(message.body,'');assert.equal(message.photo,true);
    if(kind==='wrong'){
      assert.equal(message.media_id,null);assert.deepEqual(detail.media,[]);
    }else{
      assert.equal(message.media_id,legacy);
      assert.equal(detail.media[0].available,kind==='saved');
      if(kind==='saved'){
        assert.equal((await admin.raw(detail.media[0].url)).status,200);
        assert.ok(restored.one('SELECT bytes FROM media WHERE id=?',legacy).bytes>0);
      }else assert.equal(detail.media[0].url,null);
    }
    if(kind!=='saved')assert.equal((await admin.raw(`/api/admin/media?report=${id}&media=${legacy}`)).status,403);
  }
  assert.equal(restored.one('SELECT count(*) n FROM evidence_upgrades WHERE id=14').n,1);
});
test('V14 / an ordinary text marker stays ordinary on the next restart',async t=>{
  const h=await app(t),{alice,bob}=h;
  const request=await h.chat(alice,bob);
  const {data:{mediaId}}=await alice.upload('upload-chat',{request});
  const body=`[Foto:${mediaId}]`;
  const msg=await alice.call('message',{request,body,expectedCost:5,sendToken:randomUUID()});
  assert.equal(msg.status,201);
  const id=await report(bob,'message',h.one('SELECT id FROM messages WHERE body=?',body).id);
  const {admin}=await restart(t,h),detail=await view(admin,id);
  assert.equal(detail.conversation[0].media_id,null);assert.equal(detail.conversation[0].body,body);
  assert.deepEqual(detail.media,[]);
});
test('V14 / old profile report without a snapshot excludes photos added later',async t=>{
  const h=await app(t),{alice,bob}=h;
  const request=await h.chat(alice,bob);
  const id=Number(h.run("INSERT INTO reports(reporter,target_type,target_id,created) VALUES(?,'user',?,?)",bob.id,alice.id,Date.now()-5000).lastInsertRowid);
  await alice.upload('upload-chat',{request});await alice.upload();
  h.run('DELETE FROM evidence_upgrades');
  const {admin}=await restart(t,h),detail=await view(admin,id);
  assert.deepEqual(detail.conversation,[]);assert.deepEqual(detail.posts,[]);assert.deepEqual(detail.media,[]);
});


test('V14 / the current page bypasses stale installed V13 scripts and CSS',async t=>{
  const h=await app(t);
  const page=await (await h.anon.raw('/')).text();
  const links=[...page.matchAll(/(?:src|href)="(\/v14\/[^"]+)"/g)].map(m=>m[1]);
  assert.ok(links.includes('/v14/features.js')&&links.includes('/v14/app.js')&&links.includes('/v14/design-system.css'));
  const worker=await (await h.anon.raw('/sw.js')).text();
  for(const url of links){
    const res=await h.anon.raw(url);
    assert.equal(res.status,200,url);
    assert.equal(await res.text(),readFileSync('public/'+path.basename(url),'utf8'));
    assert.ok(worker.includes("'"+url+"'"),url);
  }
  assert.equal((await h.anon.raw('/v14/server.mjs')).status,404);
});

test('V14 / legacy photo already held by a case remains readable across upgrade after reset',async t=>{
  const h=await app(t),{alice,bob}=h;
  const request=await h.chat(alice,bob);
  const {data:{mediaId}}=await alice.upload('upload-chat',{request});
  const id=await report(bob,'message',h.one('SELECT id FROM messages WHERE media_id=?',mediaId).id);
  const detail=JSON.parse(h.one('SELECT detail FROM case_evidence WHERE report_id=?',id).detail);
  delete detail.conversation[0].photo;
  detail.conversation[0].body='[Foto:'+mediaId+']';
  h.run('UPDATE case_evidence SET detail=? WHERE report_id=?',JSON.stringify(detail),id);
  h.run('DELETE FROM messages WHERE media_id=?',mediaId);
  h.run("UPDATE media SET request_id=NULL,removed=1,original_name='' WHERE id=?",mediaId);
  h.run('DELETE FROM evidence_upgrades');
  const {admin,restored}=await restart(t,h);
  const item=await view(admin,id);
  assert.equal(item.conversation[0].body,'');assert.equal(item.media.length,1);
  assert.equal((await admin.raw(item.media[0].url)).status,200);
  assert.equal((await admin.raw('/media/'+mediaId)).status,410);
  assert.equal((await admin.call('admin/action',{report:id,action:'keep'})).status,200);
  assert.equal(restored.one('SELECT purged FROM media WHERE id=?',mediaId).purged,1);
});
