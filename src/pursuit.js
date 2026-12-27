export const pursuitDuration=5;
export function newPursuit(){
 return {crashes:0,remaining:pursuitDuration,recovery:0};
}
export function advancePursuit(state,dt){
 state.remaining=Math.max(0,state.remaining-dt);
 if(state.remaining<1e-8){
  state.remaining=0;
  state.crashes=0;
  state.recovery=0;
 }
 state.recovery=Math.max(0,state.recovery-dt);
}
export function impact(state){
 if(state.recovery>0)return 'recovering';
 if(state.crashes>=1)return 'caught';
 state.crashes=1;
 state.recovery=.72;
 state.remaining=pursuitDuration;
 return 'warning';
}
