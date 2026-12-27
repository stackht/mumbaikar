import {test} from 'node:test';
import assert from 'node:assert/strict';
import {competition} from './competition.js';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {level,roles,careers} from './src/careers.js';
test('each character contributes eight checkpoints and equal maximum points',()=>{
 for(const role of roles){
  assert.equal(level(role,0).points,0);
  assert.equal(level(role,careers[role].steps.at(-1)).points,800);
 }
});
test('two players receive live updates, cannot edit each other, and keep progress on restart',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'mumbaikar-'));
 const file=join(dir,'test.sqlite');
 let api=competition(file);
 const server=createServer((req,res)=>api.handle(req,res,()=>res.end()));
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port+'/league/';
 const joinBoard=async()=> (await fetch(url+'state')).headers.get('set-cookie').split(';')[0];
 const state=cookie=>fetch(url+'state',{headers:{cookie}}).then(r=>r.json());
 const post=(cookie,id,role,value=0,score=0,done=false)=>fetch(url+'run',{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify({id:id.repeat(32),role,value,score,done})}).then(r=>r.status);
 try{
  const a=await joinBoard(),b=await joinBoard();
  const stream=await fetch(url+'live',{headers:{cookie:b},signal:AbortSignal.timeout(4000)});
  const reader=stream.body.getReader();
  await reader.read();
  assert.equal(await post(a,'a','student'),200);
  assert.equal(await post(b,'a','student',12,200),403);
  assert.equal(await post(a,'a','student',1000,200),422);
  assert.equal(await post(a,'a','student',12,200),200);
  assert.match(new TextDecoder().decode((await reader.read()).value),/update/);
  await reader.cancel();
  assert.equal((await state(b)).boards.student[0].value,12);
  await post(a,'a','student',12,200,true);
  await post(a,'a','student',19,245,true);
  await post(a,'b','student');await post(a,'b','student',20,320,true);
  await post(b,'c','cricket');await post(b,'c','cricket',3,200,true);
  const before=await state(a);
  assert.equal(before.progress.student.value,32);
  assert.equal(before.boards.all.length,2);
  assert.equal(before.boards.cricket[0].id,(await state(b)).id);
  api.close();api=competition(file);
  assert.deepEqual(await state(a),before);
 }finally{api.close();server.closeAllConnections();server.close();rmSync(dir,{recursive:true,force:true})}
});
