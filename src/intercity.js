import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {bodyWidth} from './spacing.js';

// Cross sections are in coach coordinates. Loft the tapered cab, including
// its glazing and lower fairing, instead of stretching a rectangular EMU.
export function passengerCoach(kind,end){
 const vb=kind==='vande',g=new T.Group(),parts=new Map(),w=bodyWidth/2;
 const white=0xe5e8df,blue=0x184589,red=0xa22624,glass=0x152f41,steel=0xa3acaf,black=0x212629;
 function add(c,geo){
  if(!parts.has(c))parts.set(c,[]);
  geo.deleteAttribute("uv");parts.get(c).push(geo.index?geo.toNonIndexed():geo);
 }
 function box(c,x,y,z,l,h,b){add(c,new T.BoxGeometry(l,h,b).translate(x,y,z))}
 function shell(rows,colors){
  for(let j=1;j<rows.length;j++){
   const ring=([x,width,top,floor])=>[
    [-width*.85,floor],[-width,floor+.24],[-width,1.63],[-width,1.84],[-width,2.14],
    [-width*.992,top-.69],[-width*.97,top-.34],[-width*.91,top-.13],
    [-width*.68,top-.035],[0,top],[width*.68,top-.035],[width*.91,top-.13],
    [width*.97,top-.34],[width*.992,top-.69],[width,2.14],[width,1.84],[width,1.63],
    [width,floor+.24],[width*.85,floor]
   ].map(([z,y])=>[x,y,z]);
   const a=ring(rows[j-1]),b=ring(rows[j]);
   for(let i=0;i<a.length;i++){
    const k=(i+1)%a.length;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([...a[i],...b[i],...b[k],...a[i],...b[k],...a[k]],3));
    geo.computeVertexNormals();add(colors[Math.min(i,17-i)]||black,geo);
   }
  }
 }
 const cab=vb&&end,x=cab?8.35:11.7;
 shell([[-11.7,w,4.12,.78],[x,w,4.12,.78]],vb?[blue,blue,white,white,glass,white,white,white,white]:[steel,steel,red,red,red,red,steel,steel,steel]);
 if(cab){
  shell([[x,w,4.12,.78],[9.42,1.76,4.11,.73],[10.2,1.65,4,.67],[11.05,1.48,3.6,.62],[11.7,1.28,2.99,.7],[11.98,1.1,2.57,.85]],
   [blue,blue,white,white,glass,glass,white,white,white]);
  box(white,11.92,1.7,0,.12,1.65,2.18);
  const screen=new T.BoxGeometry(1.99,.085,2.48).rotateZ(-.71).translate(11.03,3.38,0);
  add(glass,screen);
  box(black,11.99,1.12,0,.08,.31,1.25);
  for(const s of [-1,1]){
   box(blue,11.993,1.81,s*.77,.05,.48,.65);
   box(0xfff1bc,12.03,1.84,s*.77,.055,.156,.41);
   box(0xefa445,12.04,1.67,s*.77,.06,.05,.35);
  }
  box(0xefa445,12.01,2.12,0,.04,.22,.22);
 }else{
  box(steel,11.7,2.36,0,.08,2.91,3.35);
  box(black,11.82,2.32,0,.29,2.49,1.45);
  box(steel,11.988,2.34,0,.03,2.12,1);
  for(const s of [-1,1])box(0xcb2a18,11.8,1.48,s*1.35,.12,.14,.21);
 }
 box(black,-11.79,2.3,0,.32,2.6,1.5);
 box(black,0,.74,0,22.9,.35,2.8);
 for(const s of [-1,1]){
  const z=s*w;
  for(let i=0;i<(cab?11:12);i++){
   const wx=-8.35+i*1.51;
   box(black,wx,2.71,z,1.3,1.03,.04);
   box(i%4===1?0x456271:glass,wx,2.72,z+s*.027,1.204,.932,.024);
   box(0x86989b,wx,3.16,z+s*.042,1.18,.026,.012);
   if(!vb)box(steel,wx,2.7,z+s*.045,.031,.95,.022);
  }
  for(const dx of cab?[-10]:[-10,10]){
   box(black,dx,2.32,z,1.17,2.36,.032);
   box(vb?blue:steel,dx,2.32,z+s*.03,1.1,2.28,.05);
   box(glass,dx,2.7,z+s*.061,.65,.93,.03);
   box(white,dx+.48,2.1,z+s*.09,.045,.48,.04);
   for(let i=0;i<3;i++)box(black,dx,.65+i*.175,z,1.08,.06,.25);
  }
  for(const ax of [-8.45,8.45]){
   box(black,ax,.56,s*1.14,3.75,.38,.53);
   for(const off of [-1.12,1.12]){
    add(black,new T.CylinderGeometry(.42,.42,.2,16).rotateX(Math.PI/2).translate(ax+off,.59,s*.76));
    box(steel,ax+off,.61,s*1.415,.29,.15,.07);
   }
  }
  for(let i=0;i<4;i++)box(steel,-5.3+i*3.25,.55,s*.97,2.5,.52,.52);
  for(let i=0;i<6;i++)box(steel,-1,4.075,s*(.23+i*.17),19,.044,.032);
 }
 for(const x of [-7.5,6]){
  box(steel,x,4.12,0,2.84,.095,2.26);
  for(let i=-6;i<=6;i++)box(black,x+i*.18,4.173,0,.076,.018,1.94);
 }
 for(const [color,geos] of parts){
  const m=new T.MeshStandardMaterial({color,roughness:color===glass?.16:.54,metalness:.28,side:T.DoubleSide});
  if(color===0xfff1bc){m.emissive.setHex(color);m.emissiveIntensity=1.75}
  g.add(new T.Mesh(mergeGeometries(geos),m));
 }
 return g;
}
