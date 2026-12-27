import platformFile from './platforms.json?url';
import networkFile from './network.json?url';
import {lines,places,rails,journey,sample} from './network.js';
import {markers} from './route.js';

export function setupMap(getRun){
 const $=id=>document.getElementById(id);
 $('railData').href=networkFile;
 $('platformData').href=platformFile;
 const panel=$('railMap'),canvas=$('mapView'),ctx=canvas.getContext('2d'),filter=$('mapFilter');
 const colors=['#ff879e','#63c7ff','#63c7ff','#63c7ff','#66e0a0','#66e0a0','#ffce63','#ffce63','#c798ff','#c798ff','#ff9260','#ff9260'];
 const labels=['Western','Central','Central · Kasara','Central · Khopoli','Harbour · Panvel','Harbour · Goregaon','Trans-Harbour · Vashi','Trans-Harbour · Panvel','Port · Nerul–Uran','Port · Belapur–Uran','Vasai–Diva','Diva–Panvel'];
 labels.forEach((s,i)=>filter.add(new Option(s,i)));
 const stops=Object.entries(places);
 const names=stops.map(([code,p])=>p[2]+' · '+code);
 for(const s of [...names].sort())$('mapNames').append(new Option(s));
 const highlighted='DRD VR BSR BVI GMN ADH BA DDR CCG CSMT CLA TNA KYN KSRA KHPI KJT NEU VSH PNVL DIVA UNCT VDLR'.split(' ');
 let w,h,scale,cx,cy,focus,run;
 const project=([x,y])=>[w/2+(x-cx)*scale,h/2-(y-cy)*scale];
 function trace(points,color,width){
  ctx.beginPath();
  for(const p of points)ctx.lineTo(...project(p));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 function draw(){
  ctx.fillStyle='#10272d';ctx.fillRect(0,0,w,h);
  ctx.lineJoin=ctx.lineCap='round';
  const which=Number(filter.value);
  const interval=10**Math.round(Math.log10(100/scale)),unit=interval*scale;
  ctx.fillStyle='#294047';
  for(let x=(w/2-cx*scale)%unit;x<w;x+=unit)ctx.fillRect(x,0,1,h);
  for(let y=(h/2+cy*scale)%unit;y<h;y+=unit)ctx.fillRect(0,y,w,1);
  if(scale>.16)for(const rail of rails)trace(rail,'#7c969d',Math.min(2,scale*1.2));
  for(const [i,line] of lines.entries())if(which<0||i!==which)trace(line.shape,which<0?colors[i]:'#395259',scale>.3?1.5:3);
  if(which>=0)trace(lines[which].shape,colors[which],3);
  if(which<0&&scale<.015&&w>550){
   ['Western','Central','Harbour','Trans-Harbour','Port','Vasai–Panvel'].forEach((name,i)=>{
    ctx.fillStyle=colors[[0,1,4,6,8,10][i]];ctx.fillRect(18,50+21*i,16,3);
    ctx.fillStyle='#e4efee';ctx.font='12px Arial';ctx.fillText(name,41,56+i*21);
   });
  }
  const taken=[];
  const priority=code=>code===focus?3:highlighted.includes(code)?2:1;
  const visible=stops.filter(([code])=>which<0||lines[which].codes.includes(code)||code===focus).sort(([a],[b])=>priority(b)-priority(a));
  for(const [code,p] of visible){
   const [x,y]=project(p);
   if(x<0||x>w||y<0||y>h)continue;
   const major=priority(code)>1;
   if(!major&&scale<.008)continue;
   ctx.fillStyle=code===focus?'#ffd875':'white';ctx.beginPath();ctx.arc(x,y,major?4:2.4,0,Math.PI*2);ctx.fill();
   ctx.font=(major?'bold 12':'11')+'px Arial';
   const width=ctx.measureText(p[2]).width;
   const left=x+width+12<w?x+8:x-width-8;
   if(taken.some(([a,b,c])=>Math.abs(y-c)<15&&left<b&&left+width>a))continue;
   taken.push([left-6,left+width+6,y]);
   ctx.lineWidth=4;ctx.strokeStyle='#10272d';ctx.strokeText(p[2],left,y+4);ctx.fillText(p[2],left,y+4);
  }
  if(run){
   const [x,y]=project(sample(markers[run.startIndex]+run.distance));
   ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fillStyle='#ffcd59';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='white';ctx.stroke();
  }
  ctx.fillStyle='#c5dfe0';ctx.font='bold 12px Arial';ctx.fillText('↑ N',16,22);
  ctx.fillRect(16,h-15,unit,2);ctx.fillText(interval>=1000?interval/1000+' km':interval+' m',16,h-23);
 }
 function fit(){
  const p=filter.value==='-1'?stops.map(([,point])=>point):lines[+filter.value].shape;
  const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]);
  const x=Math.min(...xs),y=Math.min(...ys),dx=Math.max(...xs)-x,dy=Math.max(...ys)-y;
  cx=x+dx/2;cy=y+dy/2;scale=Math.min((w-72)/dx,(h-64)/dy);focus=null;draw();
 }
 function size(){
  if(!panel.open)return;
  w=canvas.clientWidth;h=canvas.clientHeight;
  const ratio=Math.min(2,devicePixelRatio);
  canvas.width=w*ratio;canvas.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);fit();
 }
 function open(inRun){
  run=inRun?getRun():null;filter.value='-1';$('mapSearch').value='';
  $('mapCaption').textContent=run?journey.slice(run.startIndex).filter((p,i)=>!i||p.transfer!=null||p===journey.at(-1)).map(p=>places[p.code][2]).join(' → '):'Drag to pan · Zoom in for individual tracks';
  panel.showModal();size();
  if(run){[cx,cy]=sample(markers[run.startIndex]+run.distance);scale=.035;draw()}
 }
 $('showMap').onclick=()=>open(false);$('currentMap').onclick=()=>open(true);
 $('closeMap').onclick=()=>panel.close();filter.onchange=fit;
 $('mapSearch').oninput=e=>{
  const key=e.target.value.trim().toLowerCase();
  const found=stops.find(([code,p],i)=>[names[i],code,p[2]].some(v=>v.toLowerCase()===key));
  if(found){focus=found[0];[cx,cy]=found[1];scale=.45;draw()}
 };
 addEventListener('resize',size);
 function zoom(factor,x=w/2,y=h/2){
  const old=scale;scale=Math.max(.001,Math.min(12,scale*factor));
  cx+=(x-w/2)*(1/old-1/scale);cy-=(y-h/2)*(1/old-1/scale);draw();
 }
 $('mapPlus').onclick=()=>zoom(2);$('mapMinus').onclick=()=>zoom(.5);$('mapFit').onclick=fit;
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002),e.offsetX,e.offsetY)};
 const fingers=new Map();
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.offsetX,e.offsetY])};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>fingers.delete(e.pointerId);
 canvas.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  const [x,y]=fingers.get(e.pointerId),a=e.offsetX,b=e.offsetY;
  fingers.set(e.pointerId,[a,b]);
  if(fingers.size===2){
   const [u,v]=[...fingers].find(([id])=>id!==e.pointerId)[1];
   zoom(Math.hypot(a-u,b-v)/Math.max(1,Math.hypot(x-u,y-v)),(u+a)/2,(v+b)/2);
  }else{cx-=(a-x)/scale;cy+=(b-y)/scale;draw()}
 };
}
