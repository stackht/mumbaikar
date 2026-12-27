import {standings,snapshot,validUpdate,plausible} from '../../standings.js';

const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
const digest=async token=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))));
let ready;
function prepare(db){
 return db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY, key TEXT UNIQUE)'),
  db.prepare('CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, player INTEGER, role TEXT, started INTEGER, value INTEGER DEFAULT 0, score INTEGER DEFAULT 0, done INTEGER DEFAULT 0)'),
  db.prepare('CREATE TABLE IF NOT EXISTS totals(player INTEGER,role TEXT,value INTEGER,best INTEGER, PRIMARY KEY(player,role))'),
  db.prepare('CREATE TRIGGER IF NOT EXISTS rank_run AFTER UPDATE ON runs WHEN NEW.value>0 OR NEW.score>0 BEGIN INSERT INTO totals(player,role,value,best) VALUES(NEW.player,NEW.role,NEW.value-OLD.value,NEW.score) ON CONFLICT(player,role) DO UPDATE SET value=value+excluded.value,best=max(best,excluded.best); END')
 ]);
}
export async function onRequest({request,env}){
 const db=env.LEAGUE;
 const headers=new Headers({'Cache-Control':'private, no-store'});
 const send=(status,data={})=>Response.json(data,{status,headers});
 if(!db)return send(503,{error:'Missing LEAGUE database binding'});
 const path=new URL(request.url).pathname;
 if(request.headers.get('sec-fetch-site')==='cross-site')return send(403);
 try{
  await (ready??=prepare(db).catch(e=>{ready=null;throw e}));
  const token=request.headers.get('cookie')?.match(/(?:^|;\s*)mumbai_player=([a-f0-9]{64})(?:;|$)/)?.[1];
  let player=token&&await db.prepare('SELECT id FROM players WHERE key=?').bind(await digest(token)).first('id');
  if(path==='/league/state'&&request.method==='GET'){
   if(!player){
    const key=hex(crypto.getRandomValues(new Uint8Array(32)));
    player=await db.prepare('INSERT INTO players(key) VALUES(?) RETURNING id').bind(await digest(key)).first('id');
    headers.set('Set-Cookie','mumbai_player='+key+'; HttpOnly; SameSite=Lax; Path=/league; Max-Age=31536000'+(request.url.startsWith('https:')?'; Secure':''));
   }
   const {results}=await db.prepare('SELECT player,role,value,best FROM totals').all();
   return send(200,{...snapshot(standings(results),player),poll:true});
  }
  if(!player)return send(401);
  if(path!=='/league/run'||request.method!=='POST'||request.headers.get('content-type')!=='application/json')return send(404);
  if(Number(request.headers.get('content-length'))>1024)return send(413);
  const body=await request.json();
  if(!validUpdate(body))return send(400);
  const {id,role,value,score,done}=body;
  const now=Date.now();
  const row=await db.prepare('SELECT * FROM runs WHERE id=?').bind(id).first();
  if(!row){
   if(value||score||done)return send(409);
   await db.prepare('INSERT OR IGNORE INTO runs(id,player,role,started) VALUES(?,?,?,?)').bind(id,player,role,now).run();
   return send(200);
  }
  if(row.player!==player||row.role!==role)return send(403);
  if(!plausible(body,(now-row.started)/1000))return send(422);
  await db.prepare('UPDATE runs SET value=?,score=?,done=? WHERE id=? AND player=? AND done=0 AND value<=? AND score<=?')
   .bind(value,score,Number(done),id,player,value,score).run();
  return send(200);
 }catch(e){
  if(e instanceof SyntaxError)return send(400);
  console.error(e);return send(500);
 }
}
