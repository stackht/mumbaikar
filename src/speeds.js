export const runningSpeed=8.5,maxRunningSpeed=13;
export const tiredSpeed=runningSpeed*.75;
export const routeSpeeds={slow:50/3.6,ac:75/3.6,fast:90/3.6};
export const passingSpeeds={fast:routeSpeeds.fast,reverse:-90/3.6,slow:routeSpeeds.slow};
// Count only time in the chase. The curve eases into its cap after 3 minutes.
export const difficulty=(t=0)=>1-(1-Math.min(1,Math.max(0,t)/180))**2;
export const rampSpeed=t=>runningSpeed+(maxRunningSpeed-runningSpeed)*difficulty(t);
export const approaches=[0,80/3.6,100/3.6];
