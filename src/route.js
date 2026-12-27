 // Cumulative route km from Churchgate, in southbound station order.
 // https://railtribe.in/train/90913 and https://railtribe.in/map/train/93007-churchgate-dahanu-road-local
 const km=[
  124.4,112.1,102.7,97.9,91.4,82.9,76.6,68.8,60.2,56,
  51.9,48.1,43.5,40,36.7,34.3,31.5,29.5,27,25.6,23.9,
  21.9,19.8,17.7,16.4,14.6,13,11.6,10.5,9,7.5,5.9,4.4,3.7,2.1,1.3,0
 ];
 export const realMarkers=km.map(v=>Math.round((km[0]-v)*1000));
 // Scale all intervals uniformly so Borivali to Kandivali takes 430 game metres.
 export const compression=430/(realMarkers[16]-realMarkers[15]);
 const original=realMarkers.map(m=>Math.round(m*compression));
 export let markers=original;
 export function markerList(steps){
  const next=[0];
  for(let i=1;i<steps.length;i++){
   const {line,metres}=steps[i];
   next.push(line===0||line===5&&i<=26&&steps[18]?.code==='GMN'?original[i]:next[i-1]+Math.round(metres*compression));
  }
  return next;
 }
 export function useItinerary(steps){markers=markerList(steps)}
 export function stationAt(position,points=markers){
  let lo=0,hi=points.length;
  while(hi-lo>1){
   const mid=(lo+hi)>>1;
   if(points[mid]<=position)lo=mid;
   else hi=mid;
  }
  return lo;
 }
 export function nearestStation(position){
  const i=stationAt(position);
  return markers[i+1]-position<position-markers[i]?i+1:i;
 }
