import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The underside of the copper conductor sits on the carbon strip.
export const contactY=8.62,wireOffset=.54,wireRadius=.013;
export const collectorY=4.455;
export function followWire(group,centerX){
 const angle=group.rotation.z;
 const x=wireOffset+centerX-group.position.x;
 const bottom=contactY-wireRadius;
 const strip=(bottom-group.position.y)*Math.cos(angle)-x*Math.sin(angle);
 group.scale.y=strip/(collectorY+.047/2);
}

// Coach equipment is batched once. Each instance moves with its own car.
export function railwayProps(mats){
 const stop=new THREE.MeshBasicMaterial(),clear=new THREE.MeshBasicMaterial();
 const templates={};
 function build(name,draw){
  const parts=new Map();
  function add(mat,g,x,y,z){
   if(!parts.has(mat))parts.set(mat,[]);
   parts.get(mat).push(g.translate(x,y,z));
  }
  const box=(m,x,y,z,w,h,d,tilt=0)=>add(m,new THREE.BoxGeometry(w,h,d).rotateZ(tilt),x,y,z);
  const disc=(m,x,y,z,r,d)=>add(m,new THREE.CylinderGeometry(r,r,d,16).rotateX(Math.PI/2),x,y,z);
  const pin=(m,x,y,z,r,h)=>add(m,new THREE.CylinderGeometry(r,r,h,16),x,y,z);
  function strut(m,a,b,r){
   const v=new THREE.Vector3(...a),w=new THREE.Vector3(...b);
   const axis=w.clone().sub(v),mid=v.lerp(w,.5);
   const g=new THREE.CylinderGeometry(r,r,axis.length(),10);
   g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
   add(m,g,mid.x,mid.y,mid.z);
  }
  draw(box,disc,pin,strut,add);
  const group=new THREE.Group();
  for(const [mat,geos] of parts){
   const mesh=new THREE.Mesh(mergeGeometries(geos),mat);
   if(mat===stop)mesh.name='stop';
   if(mat===clear)mesh.name='clear';
   mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
  templates[name]=group;
 }
 const {steel,rail,yellow,dark,cream}=mats;
 const paint=(color,metalness=.42)=>new THREE.MeshStandardMaterial({color,metalness,roughness:.48});
 const oxide=paint(0xa73d20),porcelain=paint(0x724632,.16),aluminium=paint(0xadb4b6),rubber=paint(0x232528,.1);
 const sides=[-1,1];
 for(const name of Object.keys(obstacles)){
  build(name,(box,disc,pin,strut,add)=>{
   // Feet penetrate the rounded roof. Each rail has a gasket and bolted flange.
   for(const side of sides){
    const x=side*.96;
    box(rubber,x,-.1,0,.23,.25,1.32);
    box(steel,x,.044,0,.2,.065,1.32);
    for(const z of [-.56,.56])pin(rail,x,.089,z,.041,.04);
   }
   function stripe(y,z){
    box(rubber,0,y,z,2.31,.21,.09);
    for(let i=-4;i<=4;i++)box(yellow,i*.245,y,z+.051,.128,.208,.016,-.39);
   }
   if(name==='pantograph'){
    for(const z of [-.44,.44]){
     for(const x of [-.96,.96]){
      pin(steel,x,.23,z,.055,.32);
      for(let k=0;k<5;k++)pin(porcelain,x,.12+k*.052,z,.11,.034);
     }
     box(rail,0,.4,z,2.15,.092,.105);
    }
    // Long articulated arms leave the insulators and base at their original size.
    const elbow=2.35,head=collectorY-.1;
    for(const sign of sides){
     const x=sign*.55;
     strut(oxide,[x,.44,-.46],[x,elbow,1.05],.067);
     strut(oxide,[x,elbow,1.05],[sign*.33,head,-.23],.052);
     strut(steel,[x,.42,.42],[x,elbow,1.32],.027);
     strut(steel,[x,elbow,1.32],[sign*.33,head,-.04],.027);
     strut(steel,[x,elbow,1.05],[x,elbow,1.32],.049);
     strut(oxide,[x,elbow,1.05],[-x,.44,-.46],.035);
     strut(steel,[x-.09,elbow,1.05],[x+.09,elbow,1.05],.094);
     for(const z of [-.34,-.1]){
      strut(rail,[sign*.91,collectorY-.01,z],[sign*1.21,collectorY-.19,z],.031);
      box(rubber,0,collectorY,z,1.88,.047,.068);
     }
     box(steel,sign*.33,collectorY-.06,-.22,.067,.08,.43);
    }
    stripe(.41,.51);
   }else if(name==='gantry'){
    for(const side of sides){
     const x=side*1.04;
     for(const z of [-.38,.38])box(rail,x,.83,z,.106,1.58,.106);
     for(let k=0;k<3;k++){
      const z=k%2?.38:-.38;
      strut(aluminium,[x,.12+k*.47,z],[x,.59+k*.47,-z],.036);
     }
     box(steel,x,1.68,0,.22,.13,1.03);
     strut(steel,[x,1.09,.36],[x*.67,1.61,.36],.05);
    }
     // Keep the gantry inside one coach roof. It is a roof obstacle, never a
     // track-spanning flyover, so its feet and crossbar must not reach adjacent lanes.
     for(const z of [-.34,.34]){
     for(const y of [1.43,1.78])box(rail,0,y,z,2.4,.075,.1);
     for(let k=0;k<10;k++)box(aluminium,k*.19-.855,1.61,z,.042,.41,.055,k%2?.56:-.56);
    }
    stripe(1.42,.41);
   }else if(name==='roofUnit'){
    box(aluminium,0,.415,0,2.15,.69,1.38);
    box(steel,0,.76,0,2.22,.055,1.43);
    for(const sign of sides){
     const x=sign*.53;
     box(rubber,x,.416,.7,.94,.49,.04);
     for(let i=0;i<7;i++)box(steel,x,.21+i*.066,.729,.92,.026,.067);
     pin(rubber,x,.8,0,.43,.032);
     for(let k=0;k<6;k++)add(steel,new THREE.BoxGeometry(.66,.014,.105).rotateY(k*Math.PI/6),x,.826,0);
     for(let k=1;k<=5;k++){
      const ring=new THREE.TorusGeometry(.079*k,.009,5,28).rotateX(Math.PI/2);
      add(aluminium,ring,x,.86,0);
     }
     pin(steel,x,.86,0,.082,.035);
     for(const z of [-.48,0,.48])box(rail,sign*1.08,.415,z,.023,.59,.025);
    }
    box(yellow,0,.72,.728,2.09,.052,.018);
   }else{
    for(const side of sides){
     const x=side*.96;
     box(oxide,x,.39,0,.095,.66,.1);
     strut(steel,[x,.08,-.5],[x,.57,0],.039);
     disc(cream,x,.64,.123,.05,.018);
    }
    stripe(.59,.06);
    box(oxide,0,.32,0,2.09,.058,.062);
   }
  });
 }
 build('signal',(box,disc)=>{
  box(rail,0,.27,0,.46,.54,.46);
  box(cream,0,2.78,0,.14,5.38,.14);
  box(dark,0,5.44,0,.5,1.44,.32);
  for(let k=0;k<3;k++){
   const y=5.02+k*.42;
   disc(rail,0,y,.175,.189,.12);
   disc(k===0?stop:k===2?clear:dark,0,y,.252,.139,.06);
   box(dark,0,y+.19,.29,.39,.04,.36);
  }
  for(let k=0;k<10;k++)box(rail,.22,.65+k*.34,-.13,.36,.029,.06);
  box(rail,.4,2.14,-.13,.037,3.3,.05);
 });
 return templates;
}

export const obstacles={
 pantograph:{hint:'Pantograph · Change lane',depth:.7},
 gantry:{hint:'Gantry · Slide',depth:.42},
 roofUnit:{hint:'Roof unit · Jump',depth:.76,height:.88},
 barrier:{hint:'Barrier · Jump',depth:.22,height:.71}
};
export function clearsObstacle(type,height,slide){
 if(type==='gantry')return slide>0;
 return type!=='pantograph'&&height>=obstacles[type].height;
}
export function nextCoachPair(random){
 // Only one forward lane receives an obstacle per row.
 const lane=random()<.5?0:1;
 const type=Object.keys(obstacles)[Math.floor(random()*4)];
 return {lane,type,clearLane:1-lane};
}
