import {DatabaseSync} from 'node:sqlite';
import {randomBytes,createHash} from 'node:crypto';
import {homedir} from 'node:os';
import {join,dirname} from 'node:path';
import {mkdirSync} from 'node:fs';
import {standings,snapshot,validUpdate,plausible} from './standings.js';

export function competition(path=process.env.LEAGUE_DB||join(homedir(),'.mumbaikar','league.sqlite')){
 if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});
 const db=new DatabaseSync(path);
 db.exec(`
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY, key TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, player INTEGER, role TEXT,
   started INTEGER, value INTEGER DEFAULT 0, score INTEGER DEFAULT 0, done INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS runner ON runs(player,role);
 `);
 const sql=s=>db.prepare(s);
 const find=sql('SELECT id FROM players WHERE key=?');
 const add=sql('INSERT INTO players(key) VALUES (?)');
 const read=sql('SELECT * FROM runs WHERE id=?');
 const begin=sql('INSERT INTO runs(id,player,role,started) VALUES(?,?,?,?)');
 const update=sql('UPDATE runs SET value=?,score=?,done=? WHERE id=?');
 const totals=sql('SELECT player,role,sum(value) value,max(score) best FROM runs WHERE score>0 OR value>0 GROUP BY player,role');
 const streams=new Set();
 let cache;
 const digest=token=>createHash('sha256').update(token).digest('hex');
 const keep=setInterval(()=>{for(const s of streams)s.write(': live\n\n')},20000);
 keep.unref();
 let pending=false;
 function changed(){
  cache=null;
  if(pending)return;
  pending=true;
  setTimeout(()=>{pending=false;for(const s of streams)s.write('data: update\n\n')},150);
 }
 async function handle(req,res,next){
  const url=req.url.split('?')[0];
  if(!url.startsWith('/league/'))return next();
  res.setHeader('Cache-Control','no-store');
  const send=(status,data={})=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
  try{
   if(req.headers['sec-fetch-site']==='cross-site')return send(403);
   const token=req.headers.cookie?.match(/(?:^|;\s*)mumbai_player=([a-f0-9]{64})(?:;|$)/)?.[1];
   let player=token&&find.get(digest(token))?.id;
   if(url==='/league/state'&&req.method==='GET'){
    if(!player){
     const key=randomBytes(32).toString('hex');
     player=add.run(digest(key)).lastInsertRowid;
     const secure=req.socket.encrypted||req.headers['x-forwarded-proto']==='https';
     res.setHeader('Set-Cookie','mumbai_player='+key+'; Path=/league; Max-Age=31536000; HttpOnly; SameSite=Lax'+(secure?'; Secure':''));
    }
    return send(200,snapshot(cache??=standings(totals.all()),player));
   }
   if(!player)return send(401);
   if(url==='/league/live'&&req.method==='GET'){
    res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no','Cache-Control':'no-cache, no-transform'});
    streams.add(res);res.on('close',()=>streams.delete(res));
    res.write('data: ready\n\n');return;
   }
   if(url!=='/league/run'||req.method!=='POST'||req.headers['content-type']!=='application/json')return send(404);
   let data='';
   for await(const part of req){data+=part;if(data.length>1024)return send(413)}
   const body=JSON.parse(data);
   if(!validUpdate(body))return send(400);
   const {id,role,value,score,done}=body;
   const now=Date.now();
   let row=read.get(id);
   if(!row){
    if(value||score||done)return send(409);
    begin.run(id,player,role,now);return send(200);
   }
   if(row.player!==player||row.role!==role)return send(403);
   if(row.done||row.value>value||row.score>score)return send(200);
   if(!plausible(body,(now-row.started)/1000))return send(422);
   update.run(value,score,Number(done),id);
   changed();return send(200);
  }catch(e){if(!(e instanceof SyntaxError))console.error(e);send(e instanceof SyntaxError?400:500)}
 }
 return {handle,close(){clearInterval(keep);for(const s of streams)s.end();db.close()}};
}
