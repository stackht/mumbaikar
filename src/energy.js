import {runningSpeed,tiredSpeed} from './speeds.js';
import {pursuitDuration} from './pursuit.js';
export const newEnergy=()=>({stamina:100,tired:false,magnet:0,pace:1});
export function updateEnergy(energy,chase,dt,aboard=false){
 energy.magnet=Math.max(0,energy.magnet-dt);
 let exhausted=false;
 if(energy.tired){
  energy.stamina=Math.min(100,energy.stamina+dt*9);
  if(energy.stamina>=45-1e-8)energy.tired=false;
 }else if(!aboard){
  energy.stamina=Math.max(0,energy.stamina-dt*2.5);
  if(energy.stamina<1e-8){
   energy.stamina=0;energy.tired=true;exhausted=true;
   chase.remaining=Math.max(chase.remaining,pursuitDuration);
  }
 }
 energy.pace+=((energy.tired?tiredSpeed/runningSpeed:1)-energy.pace)*(1-Math.exp(-dt*9));
 return exhausted;
}
export function collectPower(energy,type){
 if(type==='stamina'){
  energy.stamina=100;energy.tired=false;energy.pace=1;
 }else if(type==='magnet')energy.magnet=Math.min(18,energy.magnet+9);
}
export const hasMagnet=(run,role)=>run.energy.magnet>0||(role==='magnet'&&run.power>0);
