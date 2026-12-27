// Track centre pitch in world metres. Broad-gauge wheel spacing is unchanged.
export const bodyWidth=3.64;
export const widthScale=bodyWidth/3.24;
export const pitch=bodyWidth+.86;
export const platformShift=pitch-3.5;
export const laneX=lane=>(lane-1)*pitch;
export const laneAt=x=>1+Math.sign(x)*Math.ceil(Math.abs(x)/pitch-.5);
