/* Kyber Zona: звук стартових вогнів (процедурний, без файлів).
   Саме табло тепер 3D-об'єкт над лінією старту (game/assets/js/mods.js, KyberBoard),
   а сигнали воно викликає звідси в момент, коли загоряється лампа. */
(()=>{
/* ---------- звук: сигнали рахуються один раз, потім тільки програються ---------- */
let ac=null,master=null,buf=null,vol=1,live=[];
function make(dur,f,chirp){
 const r=ac.sampleRate,n=r*(dur+.25)|0,b=ac.createBuffer(1,n,r),d=b.getChannelData(0);let ph=0,sub=0;
 for(let i=0;i<n;i++){const t=i/r;
  ph+=6.2832*f*(1+chirp*Math.exp(-t*60))/r;sub+=6.2832*(55+110*Math.exp(-t*25))/r;
  const env=t<dur?Math.min(t/.004,1,(dur-t)/.03):0;
  d[i]=env*(.3*Math.sin(ph)+.1*Math.sin(2*ph)+.06*Math.sin(3*ph))+.35*Math.sin(sub)*Math.exp(-t*14)*Math.min(t/.003,1)}
 const e=r*.11|0;for(let i=e;i<n;i++)d[i]+=d[i-e]*.22;           /* коротке відлуння */
 const tail=r*.02|0;for(let i=0;i<tail;i++)d[n-1-i]*=i/tail;
 return b}
function unlock(ctx){
 if(!ac){ac=ctx||new (window.AudioContext||window.webkitAudioContext)();
  master=ac.createGain();master.gain.value=vol;master.connect(ac.destination);
  buf={red:make(.22,740,.6),go:make(1.1,1480,.9)}}
 if(ac.resume)ac.resume()}
function setVolume(v){vol=Math.max(0,Math.min(1,+v||0));if(master)master.gain.value=vol}
function beep(name){if(!ac||!buf)return;const s=ac.createBufferSource();s.buffer=buf[name];s.connect(master);s.start();live.push(s);
 s.onended=()=>{const i=live.indexOf(s);if(i>=0)live.splice(i,1)}}
function mute(){live.slice().forEach(s=>{try{s.stop()}catch(e){}});live=[]}

window.KyberLights={unlock,setVolume,beep,stop:mute};
})();
