import {stationDetails} from './stations.js';
const clips=import.meta.glob('/public/audio/announcements/*.mp3',{eager:true,query:'?url',import:'default'});
let active=null;
let previousVolume=.36;
function urlFor(name){return clips['/public/audio/announcements/'+name+'.mp3']}
export function announceStation(index,phase,music,muted){
 if(muted)return;
 const code=stationDetails[index]?.code.toLowerCase();
 const url=urlFor(code+'-'+phase);
 if(!url)return;
 if(active){active.pause();active=null;music.volume=.36}
 const sound=new Audio(url);active=sound;sound.volume=.9;previousVolume=music.volume;music.volume=.16;
 const done=()=>{if(active===sound){active=null;music.volume=previousVolume}};
 sound.addEventListener('ended',done,{once:true});sound.addEventListener('error',done,{once:true});sound.play().catch(done);
}
export function stopAnnouncement(music){if(active){active.pause();active=null;music.volume=.36}}
export function pauseAnnouncement(){active?.pause()}
export function resumeAnnouncement(){active?.play().catch(()=>{})}

