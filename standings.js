import {roles,level} from './src/careers.js';
export function standings(totals){
  const all=new Map();
  for(const {player,role,value,best} of totals){
   if(!all.has(player))all.set(player,{id:player,points:0,count:0,best:0,progress:{}});
   const p=all.get(player),stage=level(role,value);
   p.progress[role]={value,best,...stage};
   p.points+=stage.points;p.count+=stage.count;p.best=Math.max(p.best,best);
  }
  const boards={};
  for(const role of ['all',...roles]){
   const rows=Array.from(all.values(),p=>role==='all'?p:{id:p.id,...p.progress[role]})
    .filter(p=>p.points!==undefined)
    .sort((a,b)=>b.count-a.count||b.points-a.points||b.best-a.best||a.id-b.id);
   boards[role]=rows.map(({id,points,count,best,value},i)=>({id,points,count,best,value,rank:i+1}));
  }
  return {all,boards};
 }
 export function snapshot({all,boards},player){
  return {id:player,progress:all.get(player)?.progress||{},boards:Object.fromEntries(
    Object.entries(boards).map(([key,rows])=>[key,rows.filter((p,i)=>i<50||p.id===player)]))};
 }

export function validUpdate(body){
 if(!body||typeof body.id!=='string')return false;
 const {id,role,value,score,done}=body;
 return /^[a-f0-9]{32}$/.test(id)&&roles.includes(role)&&typeof done==='boolean'&&
  [value,score].every(n=>Number.isSafeInteger(n)&&n>=0);
}
export function plausible({role,value,score},seconds){
 const elapsed=seconds+3;
 const max={student:elapsed*14,worker:Math.min(52,elapsed*38/107),vendor:elapsed*13,cricket:elapsed*2};
 return value<=max[role]&&score<=elapsed*450+150;
}
