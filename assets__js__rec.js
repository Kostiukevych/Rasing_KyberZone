/* два варіанти запису: повний (3D + спідометр + кнопки + звук) та як раніше */
(()=>{const g=document.getElementById('game'),b=document.getElementById('recb'),f=document.getElementById('engine'),old=b.onclick;
let rec=null,busy=false;
const m=document.createElement('div');m.style.cssText='position:absolute;right:10px;top:120px;z-index:300;display:none';
m.innerHTML='<button class="xb" style="display:block">🎬 Повний: звук + спідометр + кнопки</button><button class="xb" style="display:block">⏺ Як раніше</button>';g.append(m);
const[A,B]=m.children;
B.onclick=e=>{m.style.display='none';busy=!busy;old.call(b,e)};
addEventListener('message',e=>{if(e.source===f.contentWindow&&e.data&&((e.data.k==='recst'&&!e.data.on)||e.data.k==='video'))busy=false});
b.onclick=e=>{if(rec)return rec.stop();if(busy){busy=false;return old.call(b,e)}m.style.display=m.style.display==='none'?'block':'none'};
A.onclick=()=>{m.style.display='none';try{full()}catch(e){alert('Запис не запустився: '+e.message)}};
function full(){const w=f.contentWindow,d=f.contentDocument,gl=[...d.querySelectorAll('canvas')].find(c=>c.__gl&&c.isConnected);
 const v=document.createElement('video');v.muted=true;v.srcObject=gl.captureStream(30);v.play();
 const k=Math.min(1,1280/innerWidth),cv=document.createElement('canvas');cv.width=innerWidth*k&~1;cv.height=innerHeight*k&~1;const x=cv.getContext('2d');
 const ac=new AudioContext(),out=ac.createMediaStreamDestination();ac.resume();
 [window,w].forEach(q=>q.__tap&&q.__tap.forEach(s=>ac.createMediaStreamSource(s.stream).connect(out)));
 const seen=c=>{const r=c.getBoundingClientRect(),s=c.ownerDocument.defaultView.getComputedStyle(c);return r.width&&s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>0?r:null};
 let raf;(function draw(){x.setTransform(k,0,0,k,0,0);x.fillStyle='#000';x.fillRect(0,0,innerWidth,innerHeight);x.drawImage(v,0,0,innerWidth,innerHeight);
  [...d.querySelectorAll('canvas'),...g.querySelectorAll('canvas')].forEach(c=>{if(c===gl||!c.width||!c.height)return;const r=seen(c);r&&x.drawImage(c,r.left,r.top,r.width,r.height)});
  g.querySelectorAll('.c').forEach(c=>{const r=seen(c);if(!r)return;x.strokeStyle='#3fe7ff';x.lineWidth=2;x.strokeRect(r.left,r.top,r.width,r.height);x.fillStyle='#fff';x.font='bold 14px system-ui';x.textAlign='center';x.fillText(c.textContent,r.left+r.width/2,r.top+r.height/2+5)});
  raf=requestAnimationFrame(draw)})();
 const st=cv.captureStream(30);out.stream.getAudioTracks().forEach(t=>st.addTrack(t));
 const parts=[];rec=new MediaRecorder(st,{mimeType:'video/webm',videoBitsPerSecond:5e6});
 rec.ondataavailable=e=>e.data.size&&parts.push(e.data);
 rec.onstop=()=>{rec=null;cancelAnimationFrame(raf);v.srcObject.getTracks().forEach(t=>t.stop());ac.close();b.classList.remove('on');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:'video/webm'}));a.download='holo_full_'+Date.now()+'.webm';a.click()};
 rec.start(1000);b.classList.add('on')}
document.getElementById('back').addEventListener('click',()=>{rec&&rec.stop();busy=false;m.style.display='none'});
})();
