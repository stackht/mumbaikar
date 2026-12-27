import {careers,roles,level,progressOf} from './careers.js';

const $=id=>document.getElementById(id);
const label=id=>'Runner '+String(id).padStart(3,'0');
const makeId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
export function leaderboard(){
 let state,online=false,selected='student',tab='all',watch,notice,loading,dirty=false;
 const buttons={};
 function paint(){
  const c=careers[selected],value=state?.progress[selected]?.value||0;
  const stage=level(selected,value);
  $('careerTitle').textContent=c.title+'   ·   '+stage.count+' / '+c.steps.length;
  $('careerValue').textContent=!state?'Connecting to local league…':stage.next?value+' / '+stage.next+' '+c.unit+'  →':'Career complete · '+value+' '+c.unit;
  $('stages').replaceChildren(...c.steps.map(n=>{
   const i=document.createElement('i');i.className=value>=n?'earned':'';return i;
  }));
  if(!$('league').open)return;
  for(const key in buttons)buttons[key].setAttribute('aria-pressed',key===tab);
  const role=careers[tab],rows=state?.boards[tab]||[];
  const done=state?.progress[tab]?.value||0;
  $('leagueDetail').textContent=role?role.title+' · '+role.unit+' across runs':'Ranked by checkpoints across all careers. Progress points break ties, then best score.';
  if(role){
   const marks=document.createElement('div');marks.className='milestones';
   for(const n of role.steps){
    const span=document.createElement('span');span.textContent=n;
    if(n<=done)span.className='earned';marks.append(span);
   }
   $('leagueDetail').append(marks);
  }
  $('totalHeading').textContent=role?role.unit:'Points';
  $('rankRows').replaceChildren(...rows.map(p=>{
   const tr=document.createElement('tr'),you=state.id===p.id;
   if(you)tr.className='me';
   for(const field of [p.rank,label(p.id)+(you?' · You':''),p.count+' / '+(role?8:roles.length*8),role?p.value:p.points,p.best]){
    const td=document.createElement('td');td.textContent=field.toLocaleString();tr.append(td);
   }
   return tr;
  }));
  $('emptyLeague').textContent=rows.length?'':state?'Finish your first checkpoint or score points to join the board.':'Connecting…';
  $('leagueStatus').textContent=(online?(state?.poll?'Online · Updates every 5 seconds':'Live on this computer'):'Connecting to leaderboard')+(state?' · '+label(state.id)+' · Your identity is saved in this browser profile.':'');
 }
 function open(key){tab=key;$('league').showModal();paint();refresh()}
 for(const key of ['all',...roles]){
  const btn=document.createElement('button');buttons[key]=btn;
  btn.textContent=careers[key]?.name||'Overall';
  btn.onclick=()=>{tab=key;paint()};$('tabs').append(btn);
 }
 $('ranks').onclick=$('resultLeague').onclick=()=>open('all');
 $('career').onclick=()=>open(selected);
 $('closeLeague').onclick=()=>$('league').close();
 async function refresh(){
  if(loading){dirty=true;return loading}
  loading=(async()=>{
   const response=await fetch('/league/state',{cache:'no-store'});
   if(!response.ok)throw Error();
   state=await response.json();
   if(state.poll){
    online=true;paint();
    if(!watch)watch=setInterval(()=>{if($('league').open&&!document.hidden)refresh()},5000);
    return;
   }
   paint();
   if(!watch){
    watch=new EventSource('/league/live');
    watch.onmessage=()=>{online=true;refresh()};
    watch.onerror=()=>{online=false;paint()};
   }
  })().catch(()=>{online=false;paint();setTimeout(refresh,5000)}).finally(()=>{
   loading=null;if(dirty){dirty=false;refresh()}
  });
  return loading;
 }
 refresh();
 let sending=false;
 const queue=[];
 async function flush(){
  if(sending||!queue.length)return;
  sending=true;
  try{
   if(!state)await refresh();
   if(!state)throw Error();
   while(queue.length){
    const item=queue[0];
    const r=await fetch('/league/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item),keepalive:true});
    if(r.status===401){await refresh();throw Error()}
    if(r.status>=500)throw Error();
    if(!r.ok){$('leagueStatus').textContent='Run could not be verified.'}
    queue.shift();
   }
   if(state.poll)refresh();
  }catch{online=false;paint();setTimeout(flush,2500)}
  finally{sending=false}
 }
 function send(item){queue.push(item);flush()}
 let current;
 function sync(run,done=false,force=false){
  const t=run?.career;
  if(!t||t.finished)return;
  const value=progressOf(t.role,run);
  const score=Math.floor(run.score);
  if(!force&&run.elapsed-t.time<(t.value===value?5:.6)&&level(t.role,t.base+value).count===t.count)return;
  const stage=level(t.role,t.base+value);
  if(stage.count>t.count){
   t.count=stage.count;
   const m=$('milestone');m.hidden=false;m.textContent=careers[t.role].name+' · Checkpoint '+stage.count+' / 8';
   clearTimeout(notice);notice=setTimeout(()=>m.hidden=true,2800);
  }
  t.time=run.elapsed;t.value=value;t.finished=done;
  send({id:t.id,role:t.role,value,score,done});
 }
 window.addEventListener('pagehide',()=>sync(current,false,true));
 return {select(role){selected=role;paint()},sync,start(role,run){
  current=run;$('milestone').hidden=true;
  const base=state?.progress[role]?.value||0;
  run.career={role,id:makeId(),base,count:level(role,base).count,value:0,time:0};
  send({id:run.career.id,role,value:0,score:0,done:false});
 }};
}
