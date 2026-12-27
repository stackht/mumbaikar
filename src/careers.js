export const careers={
 student:{name:'Aarav',title:'Fund a semester',unit:'coins',steps:[10,30,75,150,300,500,750,1000]},
 worker:{name:'Meera',title:'Master the suburban network',unit:'station segments',steps:[1,2,4,7,11,16,22,30]},
 cricket:{name:'Kabir',title:'Earn a place on the team',unit:'clean jumps',steps:[1,3,7,15,25,40,65,100]},
 vendor:{name:"Prakash",title:"Deliver lunch across Mumbai",unit:"metres on foot",steps:[100,250,500,1000,2500,5000,10000,20000]}
};
export const roles=Object.keys(careers);
export function level(role,value){
 const {steps}=careers[role];
 const next=steps.findIndex(n=>value<n);
 const count=next<0?steps.length:next;
 const start=steps[count-1]||0;
 const fraction=next<0?0:(value-start)/(steps[next]-start);
 return {count,next:steps[next],points:count*100+Math.floor(fraction*100)};
}
export function progressOf(role,run){
 return role==='vendor'?Math.floor(run.stride):role==='student'?run.coins:role==='worker'?(run.furthest??run.station)-run.startIndex:run.jumps;
}
