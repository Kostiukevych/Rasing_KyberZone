(function(){
const T=THREE,$=id=>document.getElementById(id),CY=0x35ecff,ADD=T.AdditiveBlending;
const R=new T.WebGLRenderer({antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
let pr=Math.min(devicePixelRatio,1.25);R.setPixelRatio(pr);R.setSize(innerWidth,innerHeight);R.setClearColor(0x04030f);document.body.prepend(R.domElement);
const S=new T.Scene(),C=new T.PerspectiveCamera(40,innerWidth/innerHeight,.5,7000);
const pipCam=new T.PerspectiveCamera(35,220/150,.5,7000);function resizePip(){}
const cfg={scanRange:600,sens:1,maxSpeed:700,night:false};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('hv_cfg')||'{}'))}catch(e){}
function saveCfg(){try{localStorage.setItem('hv_cfg',JSON.stringify(cfg))}catch(e){}}

const hemi=new T.HemisphereLight(0xdff4ff,0x1a2a3a,.55);S.add(hemi);
const key=new T.DirectionalLight(0xffffff,.8);key.position.set(3,5,6);S.add(key);
const fogDay=new T.Fog(0x04030f,400,4200),fogNight=new T.Fog(0x010108,200,2600);S.fog=fogDay;
const neon=new T.MeshBasicMaterial({color:0x8ff8ff});
const drone=new T.Group();drone.rotation.order='YXZ';
function add(g,m,parent,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
/* ===== мир: ТРАССА, КОСМОС И ГОРОД ИЗ МОЕЙ ИГРЫ (вместо игрушечного мира из файла) ===== */
const PI=Math.PI;
const sky=SpaceSky.create(T,R);S.add(sky);
Track.ground(T,S);
const TK=Track.build(T,S);Mods.gantry(TK,S);
const HOME=(()=>{const a=TK.P[TK.N-1],b=TK.P[1],tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz),p=TK.P[0];return{x:p.x-tx/l*90,y:48,z:p.z-tz/l*90,h:Math.atan2(tx,tz)}})();
const things=[],BBV=new T.Vector3(),BBS=new T.Vector3(),V3=new T.Vector3();
/* у цели нет своей геометрии (дома рисует инстансинг), поэтому «габарит» считаем по размерам */
const bb=o=>{o.b.setFromCenterAndSize(BBV.set(o.g.position.x,o.g.position.y+o.sz.y/2,o.g.position.z),o.sz);return o.b};
function thing(name,x,y,z,sx,sy,sz,move,kind){const g=new T.Object3D();g.position.set(x,y,z);
 const o={name,g,move:move||0,sz:new T.Vector3(sx,sy,sz),b:new T.Box3(),vel:new T.Vector3(),kind:kind||'static',locked:false,track:[],lastScan:0};things.push(o);return o}
const trackMat=new T.LineBasicMaterial({color:0xff5ad0,transparent:true,opacity:.6,blending:ADD});
function addTrail(o){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(60*3),3));
 const l=new T.Line(g,trackMat);l.frustumCulled=false;S.add(l);o.trackLine=l}
function updateTracks(){things.forEach(o=>{if(!o.trackLine)return;const pos=o.trackLine.geometry.attributes.position;
  for(let i=0;i<60;i++){const p=o.track[i]||o.track[o.track.length-1]||[0,0,0];pos.setXYZ(i,p[0],p[1],p[2])}
  pos.needsUpdate=true;o.trackLine.geometry.setDrawRange(0,o.track.length)})}
/* ---- мото: та же машина, что выбрана в меню (слот №1/№2 из памяти браузера, иначе MotoDiva.glb) ---- */
function idbGet(key){return new Promise(ok=>{try{const r=indexedDB.open('neonModel',1);r.onupgradeneeded=()=>r.result.createObjectStore('m');r.onerror=()=>ok(null);
 r.onsuccess=()=>{try{const q=r.result.transaction('m','readonly').objectStore('m').get(key);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)}catch(e){ok(null)}}}catch(e){ok(null)}})}
async function parseBike(buf,name){if(/\.(glb|gltf)$/i.test(name))return await new Promise((ok,no)=>new T.GLTFLoader().parse(buf,'',g=>ok(g.scene),no));return new T.FBXLoader().parse(buf,'')}
async function loadBike(){let rec=null;const sel=+(localStorage.getItem('ht_veh')||0);
 if(sel===1)rec=await idbGet('bike');else if(sel===2)rec=await idbGet('bike2');
 let buf,name;if(rec&&rec.buf){buf=rec.buf;name=rec.name||'m.glb'}else{buf=await xget('assets/models/MotoDiva.glb','arraybuffer');name='MotoDiva.glb'}
 const raw=await parseBike(buf,name),box=new T.Box3().setFromObject(raw),c=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3());
 raw.position.set(-c.x,-box.min.y,-c.z);const piv=new T.Group();piv.add(raw);const k=4.2/Math.max(s.x,s.z);piv.scale.setScalar(k);
 const rot=new T.Group();rot.add(piv);rot.rotation.y=(s.x>s.z?PI/2:0)+(localStorage.getItem('hv_flip')==='1'?PI:0);   /* длинная ось -> вперёд (+Z) */
 return{root:rot}}
const bots=[];let bike=null;
const TL=TK.curve.getLength();
function spawnBots(){const N=6;
 for(let i=0;i<N;i++){const w=new T.Group();w.rotation.order='YXZ';
  let m;if(bike)m=bike.root.clone(true);else{m=new T.Mesh(new T.BoxGeometry(1.1,1.2,4.2),new T.MeshBasicMaterial({color:0xff5ad0}));m.position.y=.6}
  w.add(m);S.add(w);const o=thing('Бот',0,0,0,2.6,2.4,4.6,1,'moving');
  Object.assign(o,{w,m,s:i*430+120,v:150+i*14+(i%2)*20,side:(i%3-1)*9,ph:i*1.7,n:0,first:1});addTrail(o);bots.push(o)}}
function walk(t,dt){
 for(const o of bots){o.s+=(o.v*(.93+.07*Math.sin(t*.23+o.ph)))/3.6*1.6*dt;
  const u=(((o.s%TL)+TL)%TL)/TL,i=Math.min(TK.N-1,Math.floor(u*TK.N)),p=TK.curve.getPointAt(u),tg=TK.curve.getTangentAt(u),
   side=o.side+Math.sin(t*.9+o.ph)*3,x=p.x+TK.NX[i]*side,z=p.z+TK.NZ[i]*side,y=TK.yAt(x,z,i);
  if(o.first){o.vel.set(0,0,0);o.first=0}else o.vel.set((x-o.g.position.x)/Math.max(dt,1e-4),0,(z-o.g.position.z)/Math.max(dt,1e-4));
  o.g.position.set(x,y,z);o.w.position.set(x,y,z);o.w.rotation.set(0,Math.atan2(tg.x,tg.z),-Math.atan(TK.bk[i]),'YXZ');
  if((++o.n&3)===0){o.track.push([x,y+1.2,z]);if(o.track.length>60)o.track.shift()}}}
/* ---- цели из расстановки города (то, что ты поставил в редакторе) ---- */
async function addTarget(o){const y0=o.y||0;
 if(o.t==='m'){const m=await City.loadModel(T,o.n).catch(()=>null);if(!m)return;const k=(o.hgt||20)/m.height,w=Math.max(m.size.x,m.size.z)*k;thing(o.n.replace(/\.[^.]+$/,''),o.x,y0,o.z,w,m.size.y*k,w)}
 else if(o.t==='i'){const w=o.w||40,h=o.h||w*.6;thing('Картинка',o.x,y0,o.z,o.mode==='g'?w:w,o.mode==='g'?.5:h,o.mode==='g'?h:2)}
 else if(o.t==='f'){const w=o.w||14;thing('Фонтан',o.x,y0,o.z,w,w*2.1,w)}
 else if(o.t==='b'){const w=o.w||40;thing('Банер',o.x,y0,o.z,w,w*1.5,3)}
 else if(o.t==='s'){const sc=o.sc||5,y=y0+(TK.nd(o.x,o.z)<TK.FO?TK.yAt(o.x,o.z,TK.ni(o.x,o.z)):0);thing('Старт',o.x,y,o.z,sc*1.2,sc*1.9,sc*1.2)}}
function rebuildMenu(){const names=[...new Set(things.map(o=>o.name))].sort();menu.innerHTML='';
 names.forEach(n=>{const b=document.createElement('button');b.dataset.t=n;b.textContent=n+' ('+things.filter(o=>o.name===n).length+')';menu.append(b)});
 const off=document.createElement('button');off.dataset.t='__off';off.textContent='Вимк';menu.append(off);bindMenu()}
async function initWorld(){
 try{bike=await loadBike()}catch(e){console.warn('bike',e);toast('Мото не загрузилось — боты как коробки')}
 spawnBots();rebuildMenu();
 try{const L=await City.loadLayout();await City.loadGame(T,S,{TK,S});for(const o of (L.objs||[]))await addTarget(o)}catch(e){console.warn('view city',e)}
 rebuildMenu();toast('Объектов в мире: '+things.length)}


/* ===== звук ===== */
let AC=null,master=null,osc1=null,osc2=null,noiseSrc=null,noiseGain=null,whine=null,whineGain=null,sndOn=false;
function initSound(){
  if(AC)return;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    master=AC.createGain();master.gain.value=0;master.connect(AC.destination);
    osc1=AC.createOscillator();osc1.type='sawtooth';osc1.frequency.value=78;
    osc2=AC.createOscillator();osc2.type='sawtooth';osc2.frequency.value=82;
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;lp.Q.value=1.2;
    const g1=AC.createGain();g1.gain.value=.18;
    osc1.connect(g1);osc2.connect(g1);g1.connect(lp);lp.connect(master);osc1.start();osc2.start();
    whine=AC.createOscillator();whine.type='triangle';whine.frequency.value=620;
    whineGain=AC.createGain();whineGain.gain.value=.03;
    whine.connect(whineGain);whineGain.connect(master);whine.start();
    const bufSize=AC.sampleRate*2,buf=AC.createBuffer(1,bufSize,AC.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<bufSize;i++)d[i]=(Math.random()*2-1)*.5;
    noiseSrc=AC.createBufferSource();noiseSrc.buffer=buf;noiseSrc.loop=true;
    const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=.7;
    noiseGain=AC.createGain();noiseGain.gain.value=.05;
    noiseSrc.connect(bp);bp.connect(noiseGain);noiseGain.connect(master);noiseSrc.start();
    sndOn=true;$('snd').textContent='ЗВУК: увімкнено';
    master.gain.linearRampToValueAtTime(.55,AC.currentTime+.6);
  }catch(e){$('snd').textContent='ЗВУК: недоступний'}
}
function updateSound(thrust,spd){
  if(!AC||!sndOn)return;
  const now=AC.currentTime;
  const f=70+thrust*55+spd*1.1;
  osc1.frequency.setTargetAtTime(f,now,.08);osc2.frequency.setTargetAtTime(f*1.03,now,.08);
  whine.frequency.setTargetAtTime(520+thrust*420+spd*8,now,.08);
  whineGain.gain.setTargetAtTime(.02+thrust*.05,now,.1);
  noiseGain.gain.setTargetAtTime(.03+thrust*.12+spd*.002,now,.1);
}
function toggleSound(){if(!AC){initSound();return}sndOn=!sndOn;master.gain.linearRampToValueAtTime(sndOn?.55:0,AC.currentTime,.15);$('snd').textContent='ЗВУК: '+(sndOn?'увімкнено':'вимкнено')}
function shutter(){if(!AC||!sndOn)return;const now=AC.currentTime;const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.setValueAtTime(1800,now);o.frequency.exponentialRampToValueAtTime(600,now+.08);g.gain.setValueAtTime(.15,now);g.gain.exponentialRampToValueAtTime(.001,now+.12);o.connect(g);g.connect(AC.destination);o.start(now);o.stop(now+.13)}
function beep(){if(!AC||!sndOn)return;const now=AC.currentTime;const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(1200,now);g.gain.setValueAtTime(.08,now);g.gain.exponentialRampToValueAtTime(.001,now+.09);o.connect(g);g.connect(AC.destination);o.start(now);o.stop(now+.1)}
['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,function once(){initSound();removeEventListener(ev,once)},{once:true}));
$('snd').style.pointerEvents='auto';$('snd').style.cursor='pointer';$('snd').onclick=toggleSound;

/* ===== HUD ===== */
const fx=$('fx'),X=fx.getContext('2d'),V=new T.Vector3(),TAU=Math.PI*2;
let hudHidden=false;
function sizeFx(){const q=Math.min(devicePixelRatio,1.5);fx.width=innerWidth*q;fx.height=innerHeight*q;X.setTransform(q,0,0,q,0,0)}
sizeFx();addEventListener('resize',sizeFx);
function arc(r,a,b,w,al){X.globalAlpha=al;X.lineWidth=w;X.beginPath();X.arc(0,0,r,a,b);X.stroke()}
function line(p){X.beginPath();p.forEach((a,i)=>i?X.lineTo(a[0],a[1]):X.moveTo(a[0],a[1]));X.stroke()}
function poly(p){X.beginPath();p.forEach((a,i)=>i?X.lineTo(a[0],a[1]):X.moveTo(a[0],a[1]));X.fill()}
function toScreen(v){V.copy(v).applyMatrix4(C.matrixWorldInverse);if(V.z>-.3)return null;V.applyMatrix4(C.projectionMatrix);return [(V.x+1)*innerWidth/2,(1-V.y)*innerHeight/2]}

/* вибір цілі */
let targetType=null,lock=null,locking=false,rx=null,ry=null,gPitch=0;
const menu=$('targetMenu'),CEN=new T.Vector3(),hotLine=new T.LineBasicMaterial({color:0xffffff});
function center(o){bb(o);return o.b.getCenter(CEN)}
const hiBox=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1,1,1)),new T.LineBasicMaterial({color:0xff3d7f}));hiBox.visible=false;hiBox.frustumCulled=false;S.add(hiBox);
function mark(o,on){if(on)hiBox.visible=true;else if(o===lock)hiBox.visible=false}
function nearest(){
  if(!lock||drone.position.distanceTo(lockFrom)<3)return;
  let best=lock,bd=flat(lock)-2; // запас 2 м, щоб захват не стрибав між двома
  things.forEach(o=>{if(o.name===lock.name&&o!==lock&&flat(o)<bd){bd=flat(o);best=o}});
  if(best!==lock){setLock(best);toast('Ближча ціль: '+best.name)}
}
let vis=0,lockAt=0;
function setLock(o){
  lockAt=Date.now();
  lockFrom.copy(drone.position);
  if(lock){lock.locked=false;mark(lock,false)}
  lock=o;
  if(o){o.locked=true;mark(o,true);beep();showPip(o)}else hidePip();
}
function setType(t){targetType=t;$('bTarget').textContent='Ціль: '+(t||'Вимк');$('bTarget').classList.toggle('on',!!t)}
$('bTarget').onclick=()=>{menu.style.display=menu.style.display==='flex'?'none':'flex'};
function bindMenu(){menu.querySelectorAll('button').forEach(b=>{b.onclick=()=>{
  menu.style.display='none';
  const t=b.dataset.t;
  if(!scanOn&&t!=='__off'){toast('Скан вимкнено');return}
  if(t==='__off'){setType(null);setLock(null);toast('Захват знято');return}
  const list=things.filter(o=>o.name===t).sort((a,c)=>a.g.position.distanceTo(drone.position)-c.g.position.distanceTo(drone.position));
  if(!list.length)return;
  setType(t);
  const i=lock&&lock.name===t?(list.indexOf(lock)+1)%list.length:0;
  setLock(list[i]);toast(t+' '+(i+1)+' з '+list.length+' (натисніть ще раз — наступна)');
}})}bindMenu();
// тап по обʼєкту захоплює його, тап по пустому місцю знімає захват
function pick(x,y){
  if(!scanOn){toast('Скан вимкнено');return}
  let best=null,bd=Math.min(innerWidth,innerHeight)*.13;
  things.forEach(o=>{const s=toScreen(center(o));if(!s)return;const d=Math.hypot(s[0]-x,s[1]-y);if(d<bd){bd=d;best=o}});
  setType(best&&best.name);setLock(best);toast(best?'Захоплено: '+best.name:'Захват знято');
}
let pipTarget=null,pipSkip=0;
function showPip(o){pipTarget=o;resizePip();$('pipWrap').style.display='block';$('pipLabel').textContent='PIP · '+o.name}
function hidePip(){pipTarget=null;$('pipWrap').style.display='none';$('pipLabel').textContent=''}

function hud(t){
  const W=innerWidth,H=innerHeight,cx=W/2,cy=H/2,u=Math.min(W*.22,H*.2);
  const NEON='#2be8ff',NEON2='#8ff8ff',SOFT='#7fe9ff';
  X.clearRect(0,0,W,H);X.globalAlpha=1;
  const g=X.createRadialGradient(cx,cy,u,cx,cy,Math.max(W,H)*.7);
  g.addColorStop(0,'#0a3a7a00');g.addColorStop(1,'#031a3ccc');
  X.fillStyle=g;X.fillRect(0,0,W,H);
  if(hudHidden){X.globalAlpha=1;drawCorner();return}

  X.globalAlpha=.55;X.lineWidth=1.5;X.strokeStyle=NEON2;
  [[72,1],[H-208,-1]].forEach(a=>{const y=a[0],m=a[1];
    line([[W*.06,y-16*m],[W*.26,y],[W*.34,y+14*m],[W*.66,y+14*m],[W*.74,y],[W*.94,y-16*m]]);});
  X.fillStyle=NEON2;
  [-1,1].forEach(m=>{X.save();X.translate(cx+m*(cx-10),cy);X.scale(-m,1);X.globalAlpha=.55;
    const h=Math.min(H*.24,200);
    poly([[30,-h],[10,-h*.45],[10,-30],[24,0],[10,30],[10,h*.45],[30,h],[2,h*.5],[0,28],[12,0],[0,-28],[2,-h*.5]]);
    poly([[34,-20],[44,-9],[44,9],[34,20],[38,0]]);X.restore();});

  let hover=null,hd=Math.min(W,H)*.22;
  if(scanOn&&!lock)things.forEach(o=>{
    if(o.g.position.distanceTo(drone.position)>cfg.scanRange)return;
    const s=toScreen(center(o));if(!s)return;
    const d=Math.hypot(s[0]-cx,s[1]-cy);if(d<hd){hd=d;hover=o}});
  const cur=lock||hover,aim=(cur&&toScreen(center(cur)))||[cx,cy];
  if(rx===null){rx=cx;ry=cy}
  rx+=(aim[0]-rx)*(lock?.6:.3);ry+=(aim[1]-ry)*(lock?.6:.3);
  X.save();X.translate(rx,ry);
  const ringCol=locking?'#ffb020':(pipTarget?'#ff4fd8':NEON);
  const ringCol2=locking?'#ffd27a':(pipTarget?'#ff9cf0':NEON2);
  X.strokeStyle=ringCol;arc(u*.82,0,TAU,u*.14,.22);arc(u*.82,0,TAU,2,.85);arc(u*.64,0,TAU,1,.65);
  X.strokeStyle=ringCol2;
  X.save();X.rotate(t*.4);X.setLineDash([u*.12,u*.2]);arc(u*.98,0,TAU,3,.75);X.restore();
  X.save();X.rotate(-t*.7);X.setLineDash([3,7]);arc(u*.72,0,TAU,5,.5);X.restore();
  for(let i=0;i<24;i++){const a=i/24*TAU+t*.2;X.globalAlpha=.35;X.strokeStyle=ringCol;X.lineWidth=1;
    X.beginPath();X.moveTo(Math.cos(a)*u*1.02,Math.sin(a)*u*1.02);X.lineTo(Math.cos(a)*u*1.07,Math.sin(a)*u*1.07);X.stroke();}
  [-1,1].forEach(m=>{arc(u*1.18,m*1.5708-.5,m*1.5708+.5,6,.85);arc(u*1.3,m*1.5708-.28,m*1.5708+.28,2,.7)});

  const P=drone.position;
  const head=(((-heading*180/Math.PI)%360)+360)%360;
  const spd=Math.hypot(vel.x,vel.z)*3.6;
  const leftY=-u*1.55,leftX=-Math.min(cx-14,u*2.3);
  X.save();X.setTransform(fx.width/W,0,0,fx.width/W,0,0);X.translate(cx,cy);
  X.globalAlpha=.45;X.lineWidth=1;X.strokeStyle=NEON;
  line([[-u*.85,-u*.85],[-u*1.15,leftY],[leftX,leftY]]);
  line([[-u*.85, u*.85],[-u*1.15,-leftY],[leftX,-leftY]]);
  X.textAlign='left';X.fillStyle=NEON2;X.globalAlpha=.9;X.font='bold 12px system-ui';
  if(cur){
    const p=cur.g.position,d=p.distanceTo(P);
    const az=((Math.atan2(p.x-P.x,p.z-P.z)*180/Math.PI)+360)%360;
    X.fillText((cur.locked?'LOCKED // ':'TARGET // ')+cur.name,leftX,leftY-40);
    X.font='11px system-ui';X.fillStyle=SOFT;X.globalAlpha=.8;
    X.fillText('X '+p.x.toFixed(1)+'  Y '+p.y.toFixed(1)+'  Z '+p.z.toFixed(1),leftX,leftY-22);
    X.fillText('Висота  '+(p.y-FLOOR).toFixed(1)+' м',leftX,leftY-6);
    X.fillText('Дистанція  '+d.toFixed(1)+' м',leftX,leftY+10);
    X.fillText('Азимут  '+az.toFixed(0)+'°',leftX,leftY+26);
  }else{
    X.fillText('SIGNAL-14',leftX,leftY-22);
    X.font='11px system-ui';X.fillStyle=SOFT;X.globalAlpha=.8;
    X.fillText('Висота  '+(P.y-FLOOR).toFixed(1)+' м',leftX,leftY-6);
    X.fillText('Курс  '+head.toFixed(0)+'°',leftX,leftY+10);
    X.fillText('Швидк.  '+spd.toFixed(0)+' км/год',leftX,leftY+26);
  }

  const rightY=-u*1.55,rightX=Math.min(cx-14,u*2.3);
  X.globalAlpha=.45;X.lineWidth=1;X.strokeStyle=NEON;
  line([[u*.85,-u*.85],[u*1.15,rightY],[rightX,rightY]]);
  line([[u*.85, u*.85],[u*1.15,-rightY],[rightX,-rightY]]);
  X.textAlign='right';X.fillStyle=NEON2;X.globalAlpha=.9;X.font='bold 12px system-ui';
  if(cur){
    const sz=new T.Vector3();bb(cur);cur.b.getSize(sz);
    const os=cur.vel?Math.hypot(cur.vel.x,cur.vel.z)*3.6:0;
    X.fillText('SCAN-83',rightX,rightY-40);
    X.font='11px system-ui';X.fillStyle=SOFT;X.globalAlpha=.8;
    X.fillText('Ширина  '+sz.x.toFixed(1)+' м',rightX,rightY-22);
    X.fillText('Глибина  '+sz.z.toFixed(1)+' м',rightX,rightY-6);
    X.fillText('Висота  '+sz.y.toFixed(1)+' м',rightX,rightY+10);
    X.fillText('Швидкість  '+os.toFixed(0)+' км/год',rightX,rightY+26);
    X.fillText(cur.move?'Рухається':'Статичний',rightX,rightY+42);
  }else{
    X.fillText('SCAN-83',rightX,rightY-22);
    X.font='11px system-ui';X.fillStyle=SOFT;X.globalAlpha=.8;
    X.fillText('Скан  '+(scanOn?'ON':'OFF'),rightX,rightY-6);
    X.fillText('Режим  '+'FPV',rightX,rightY+10);
    X.fillText('Батарея  '+Math.max(0,100-(t*0.4%100)).toFixed(0)+'%',rightX,rightY+26);
  }

  X.textAlign='center';X.fillStyle=NEON2;X.globalAlpha=.55;X.font='10px system-ui';
  const info='ID HD-2049 · MODEL HOLO-X · FW 3.7.1 · CH 5.8G · TEMP 41°C · '+'OPTIC FPV';
  X.fillText(info,0,H/2-24);
  X.restore();

  let near=null,nd=60;
  things.forEach(o=>{const d=o.g.position.distanceTo(P);if(d<nd){nd=d;near=o}});
  X.textAlign='center';X.globalAlpha=near?.5+.4*Math.abs(Math.sin(t*5)):.8;
  X.strokeStyle=X.fillStyle=(near||lock)?'#ff5a6a':NEON;X.lineWidth=2.5;
  if(near||lock){line([[0,-u*.3],[u*.3,u*.18],[-u*.3,u*.18],[0,-u*.3]]);X.font='bold 18px system-ui';X.fillText('!',0,u*.1)}
  else arc(u*.1,0,TAU,2,.85);
  X.font='bold 11px system-ui';X.fillText(lock?'ЗАХОПЛЕНО':near?'УВАГА':'У НОРМІ',0,u*.36);
  if(near){X.font='10px system-ui';X.fillText(near.name+' · '+nd.toFixed(0)+' м',0,u*.52)}

  X.rotate(-roll);X.translate(0,-tip*u);
  X.strokeStyle=NEON2;X.globalAlpha=.7;X.lineWidth=1.5;
  line([[-u*.55,0],[-u*.34,0]]);line([[u*.34,0],[u*.55,0]]);
  X.restore();X.textAlign='left';

  X.font='11px system-ui';let n=0;
  (scanOn?things.filter(o=>o===cur||o.g.position.distanceTo(P)<=cfg.scanRange).sort((a,c)=>a.g.position.distanceTo(P)-c.g.position.distanceTo(P)).slice(0,45):[]).forEach(o=>{
    const d=o.g.position.distanceTo(P);
    bb(o);
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,ok=true;
    for(let i=0;i<8;i++){
      V.set(i&1?o.b.max.x:o.b.min.x,i&2?o.b.max.y:o.b.min.y,i&4?o.b.max.z:o.b.min.z).applyMatrix4(C.matrixWorldInverse);
      if(V.z>-.3){ok=false;break}
      V.applyMatrix4(C.projectionMatrix);
      const x=(V.x+1)*W/2,y=(1-V.y)*H/2;
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
    if(!ok||x1<0||x0>W||y1<0||y0>H)return;
    n++;
    const isFocus=o===cur;
    const col=isFocus?(lock?'#ff3d7f':'#ffffff'):(o.name=='Бот'?'#ff5ad0':o.name=='Авто'?'#ffd24a':o.name=='Курʼєр'?'#a48bff':o.name=='Птах'?'#9fe8ff':'#6dffb0');
    const l=Math.min(14,(x1-x0)/3);
    X.globalAlpha=isFocus?1:.7;X.strokeStyle=col;X.lineWidth=isFocus?3.5:1.5;X.shadowColor=col;X.shadowBlur=isFocus?14:0;X.beginPath();
    [[x0,y0,1,1],[x1,y0,-1,1],[x0,y1,1,-1],[x1,y1,-1,-1]].forEach(c=>{X.moveTo(c[0]+l*c[2],c[1]);X.lineTo(c[0],c[1]);X.lineTo(c[0],c[1]+l*c[3])});
    X.stroke();X.shadowBlur=0;
    const txt=(o.locked?'◆ ':'')+o.name+' · '+d.toFixed(0)+' м',tw=X.measureText(txt).width+8;
    X.globalAlpha=.85;X.fillStyle='#021018aa';X.fillRect(x0,y0-17,tw,15);
    X.fillStyle=col;X.fillText(txt,x0+4,y0-6);
  });
  X.fillStyle=NEON2;X.globalAlpha=.7;X.textAlign='left';X.fillText("Об'єктів у кадрі: "+n,12,44);
  X.globalAlpha=1;
}
function drawCorner(){const W=innerWidth,H=innerHeight;X.strokeStyle='#2be8ff';X.globalAlpha=.6;X.lineWidth=2;
  const s=28;[[20,20,1,1],[W-20,20,-1,1],[20,H-20,1,-1],[W-20,H-20,-1,-1]].forEach(c=>{
    X.beginPath();X.moveTo(c[0]+s*c[2],c[1]);X.lineTo(c[0],c[1]);X.lineTo(c[0],c[1]+s*c[3]);X.stroke()})}

/* ===== ефекти ===== */
$('bVis').onclick=()=>{vis=(vis+1)%3;
  $('bVis').textContent='Зір: '+['звичайний','нічний','тепло'][vis];$('bVis').classList.toggle('on',vis>0);
  R.domElement.style.filter=['','brightness(1.7) sepia(1) hue-rotate(60deg) saturate(3)','contrast(1.2) saturate(1.5)'][vis];
  things.forEach(o=>mark(o,o===lock))};
// імпульс: кільце по землі, зачеплені обʼєкти видно крізь стіни
const wave=add(new T.RingGeometry(.96,1,96),new T.MeshBasicMaterial({color:CY,transparent:true,side:2,blending:ADD,depthWrite:false}),S,0,.4,0);
wave.rotation.x=-Math.PI/2;wave.visible=false;
let waveR=-1,waveWait=1;
function pulse(dt){
  waveWait-=dt;
  if(scanOn&&waveWait<=0){waveWait=5;waveR=0;wave.position.x=drone.position.x;wave.position.z=drone.position.z;beep()}
  if(waveR<0)return;
  const prev=waveR;waveR+=dt*cfg.scanRange/1.7;
  things.forEach(o=>{const d=Math.hypot(o.g.position.x-wave.position.x,o.g.position.z-wave.position.z);if(d>=prev&&d<waveR)o.hit=Date.now()});
  wave.visible=true;wave.scale.setScalar(waveR);wave.material.opacity=Math.max(0,1-waveR/cfg.scanRange);
  if(waveR>cfg.scanRange){waveR=-1;wave.visible=false}
}
// голо-маршрут: стрілки по землі до захопленої цілі
const arrowG=new T.ConeGeometry(3,8,3),arrowM=new T.MeshBasicMaterial({color:0xff5ad0,transparent:true,opacity:.85,blending:ADD,depthWrite:false});
const route=Array.from({length:14},()=>{const g=new T.Group();add(arrowG,arrowM,g).rotation.x=Math.PI/2;g.visible=false;S.add(g);return g});
function updateRoute(t){
  const p=drone.position;
  const dx=lock?lock.g.position.x-p.x:0,dz=lock?lock.g.position.z-p.z:0,d=Math.hypot(dx,dz);
  route.forEach((a,i)=>{const r=25+i*40+(t*50)%40;a.visible=!!lock&&r<d-12;
    if(a.visible){a.position.set(p.x+dx/d*r,Math.max(2,p.y-30),p.z+dz/d*r);a.rotation.y=Math.atan2(dx,dz)}});
}
function effects(t){
  if(hudHidden)return;
  const W=innerWidth,H=innerHeight,now=Date.now();
  X.save();X.font='11px system-ui';X.textAlign='center';
  // варп на швидкості
  const sp=Math.min(1,Math.hypot(vel.x,vel.z)/(cfg.maxSpeed/3.6));
  if(sp>.25){X.strokeStyle='#bff8ff';X.lineWidth=1.5;X.globalAlpha=(sp-.25)*.9;X.beginPath();
    for(let i=0;i<48;i++){const a=i*2.4,f=(t*(1+i%3*.3)+i*.137)%1,m=Math.max(W,H)*.7,r=m*(.3+f*.7),r2=r+m*.18*sp;
      X.moveTo(W/2+Math.cos(a)*r,H/2+Math.sin(a)*r);X.lineTo(W/2+Math.cos(a)*r2,H/2+Math.sin(a)*r2)}
    X.stroke()}
  // мітки після імпульсу
  things.forEach(o=>{const age=(now-(o.hit||0))/2500;if(age>=1||o===lock)return;
    const q=toScreen(center(o));if(!q)return;
    const x=q[0],y=q[1],r=12;X.globalAlpha=1-age;X.strokeStyle=X.fillStyle=o.move?'#ffd24a':'#35ecff';X.lineWidth=2;
    X.beginPath();X.moveTo(x,y-r);X.lineTo(x+r,y);X.lineTo(x,y+r);X.lineTo(x-r,y);X.closePath();X.stroke();
    X.fillText(o.name+' '+o.g.position.distanceTo(drone.position).toFixed(0)+' м',x,y+r+13)});
  // аналіз захопленої цілі
  const q=lock&&toScreen(center(lock));
  if(q){const k=Math.min(1,(now-lockAt)/2500),x=q[0],y=q[1],w=136,bx=12,by=innerHeight-330;
    X.globalAlpha=.9;X.fillStyle='#ff3d7f';
    if(k<1){X.fillRect(x-60,y-50+((t*1.6)%1)*100,120,2);
      X.fillRect(bx,by,w*k,5);X.fillText('АНАЛІЗ '+Math.round(k*100)+'%',bx+w/2,by+20)}
    else{X.fillStyle='#021018cc';X.fillRect(bx,by,w,68);X.strokeStyle='#ff3d7f';X.strokeRect(bx,by,w,68);
      X.fillStyle='#dffaff';
      const d=lock.g.position.distanceTo(drone.position);
      ['ДОСЬЄ: '+lock.name+' №'+(things.filter(o=>o.name===lock.name).indexOf(lock)+1),
       'Клас: '+(lock.move?'рухомий':'нерухомий'),'Дистанція: '+d.toFixed(0)+' м',
       'Швидкість: '+(lock.move?Math.hypot(lock.vel.x,lock.vel.z)*3.6:0).toFixed(0)+' км/год'].forEach((s,i)=>X.fillText(s,bx+w/2,by+15+i*15))}
  }
  X.restore();
}

/* фото/відео */
function toast(msg){const el=$('toast');el.textContent=msg;el.style.opacity=1;clearTimeout(toast._t);toast._t=setTimeout(()=>el.style.opacity=0,1400)}
function captureFrame(){
  R.render(S,C);
  const W=R.domElement.width,H=R.domElement.height;
  const out=document.createElement('canvas');out.width=W;out.height=H;
  const ox=out.getContext('2d');
  const grd=ox.createRadialGradient(W/2,H*.42,0,W/2,H*.42,Math.max(W,H)*.7);
  grd.addColorStop(0,cfg.night?'#06121f':'#12324a');grd.addColorStop(1,'#040912');
  ox.fillStyle=grd;ox.fillRect(0,0,W,H);
  ox.drawImage(R.domElement,0,0,W,H);
  if(fpv){const q=W/innerWidth;ox.save();ox.scale(q,q);ox.drawImage(fx,0,0,innerWidth,innerHeight);ox.restore()}
  ox.strokeStyle='#8ff8ff';ox.globalAlpha=.8;ox.lineWidth=4;
  const m=Math.min(W,H)*.04,s=Math.min(W,H)*.06;
  [[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]].forEach(c=>{ox.beginPath();ox.moveTo(c[0]+s*c[2],c[1]);ox.lineTo(c[0],c[1]);ox.lineTo(c[0],c[1]+s*c[3]);ox.stroke()});
  ox.globalAlpha=.55;ox.fillStyle='#021018';ox.fillRect(m,H-m-46,W-2*m,38);
  ox.globalAlpha=.9;ox.fillStyle='#8ff8ff';ox.font='bold 16px system-ui';ox.textAlign='left';
  const P=drone.position;
  ox.fillText('HOLO-DRONE · '+new Date().toLocaleString(),m+10,H-m-22);
  ox.font='13px system-ui';
  ox.fillText('X '+P.x.toFixed(1)+'  Y '+(P.y-FLOOR).toFixed(1)+'  Z '+P.z.toFixed(1)+'  ·  '+(Math.hypot(vel.x,vel.z)*3.6).toFixed(0)+' км/год',m+10,H-m-6);
  return out;
}
function downloadCanvas(canvas,name){const url=canvas.toDataURL('image/png');const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();document.body.removeChild(a);addToGallery(url)}
function addToGallery(url){const g=$('gallery');const img=document.createElement('img');img.src=url;
  img.onclick=()=>{const a=document.createElement('a');a.href=url;a.download='holo_drone_'+Date.now()+'.png';a.click()};
  g.appendChild(img);while(g.children.length>8)g.removeChild(g.firstChild)}
function takePhoto(){const fl=$('flash');fl.style.opacity=.85;setTimeout(()=>fl.style.opacity=0,60);shutter();
  const out=captureFrame();const ts=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
  downloadCanvas(out,'holo_drone_'+ts+'.png');toast('Фото збережено')}
$('bPhoto').onclick=takePhoto;
addEventListener('keydown',e=>{if(e.code==='KeyP'){takePhoto();e.preventDefault()}});
let burstTimer=null;
$('bBurst').onclick=()=>{
  if(burstTimer){clearInterval(burstTimer);burstTimer=null;$('bBurst').classList.remove('on');toast('Серія зупинена');return}
  $('bBurst').classList.add('on');toast('Серія: 5 кадрів');let i=0;
  burstTimer=setInterval(()=>{const out=captureFrame();const ts=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
    downloadCanvas(out,'holo_burst_'+i+'_'+ts+'.png');shutter();i++;
    if(i>=5){clearInterval(burstTimer);burstTimer=null;$('bBurst').classList.remove('on');toast('Серія завершена')}},450)};
let tlapseTimer=null;
$('bTlapse').onclick=()=>{
  if(tlapseTimer){clearInterval(tlapseTimer);tlapseTimer=null;$('bTlapse').classList.remove('on');toast('Таймлапс зупинено');return}
  $('bTlapse').classList.add('on');toast('Таймлапс: кожні 2 с');
  tlapseTimer=setInterval(()=>{const out=captureFrame();const ts=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
    downloadCanvas(out,'holo_tlapse_'+ts+'.png');shutter()},2000)};
let rec=null,recChunks=[],recStream=null;
$('bVideo').onclick=()=>{
  if(rec){rec.stop();return}
  const cvs=R.domElement;if(!cvs.captureStream){toast('Запис не підтримується');return}
  recStream=cvs.captureStream(30);
  const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':
             MediaRecorder.isTypeSupported('video/webm;codecs=vp8')?'video/webm;codecs=vp8':'video/webm';
  try{rec=new MediaRecorder(recStream,{mimeType:mime,videoBitsPerSecond:4_000_000});recChunks=[];
    rec.ondataavailable=e=>{if(e.data.size)recChunks.push(e.data)};
    rec.onstop=()=>{const blob=new Blob(recChunks,{type:'video/webm'});const url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='holo_drone_'+Date.now()+'.webm';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),4000);rec=null;$('bVideo').classList.remove('on');
      $('recDot').style.display='none';toast('Відео збережено')};
    rec.start();$('bVideo').classList.add('on');$('recDot').style.display='block';toast('Запис відео…')
  }catch(e){toast('Помилка запису')}};
$('bHide').onclick=()=>{hudHidden=!hudHidden;$('bHide').classList.toggle('on',hudHidden)};

/* настройки */
$('gear').onclick=()=>{const p=$('panel');p.style.display=p.style.display==='block'?'none':'block'};
$('rScan').oninput=e=>{cfg.scanRange=+e.target.value;$('vScan').textContent=cfg.scanRange;saveCfg()};
$('rSens').oninput=e=>{cfg.sens=+e.target.value;$('vSens').textContent=cfg.sens.toFixed(1);saveCfg()};
$('rSpd').oninput=e=>{cfg.maxSpeed=+e.target.value;$('vSpd').textContent=cfg.maxSpeed;saveCfg()};
function applyDayNight(){
  if(cfg.night){S.fog=fogNight;hemi.intensity=.25;key.intensity=.25}
  else{S.fog=fogDay;hemi.intensity=.55;key.intensity=.8;document.body.style.background='radial-gradient(circle at 50% 42%,#12324a,#040912 70%)'}
}
$('bDay').onclick=()=>{cfg.night=false;applyDayNight();saveCfg();toast('День')};
$('bNight').onclick=()=>{cfg.night=true;applyDayNight();saveCfg();toast('Ніч')};
$('rScan').value=cfg.scanRange;$('vScan').textContent=cfg.scanRange;
$('rSens').value=cfg.sens;$('vSens').textContent=cfg.sens.toFixed(1);
$('rSpd').value=cfg.maxSpeed;$('vSpd').textContent=cfg.maxSpeed;
applyDayNight();

/* управление */
const G=9.8,FLOOR=1.2,AS=6,VS=5,cvs=R.domElement,ptr=new Map(),keys={};
let yaw=0,pitch=.12,camA=0,dist,fly=false,fpv=true,scanOn=true,heading,yawRate,roll,rollV,tip,tipV,aiming=false;
const vel=new T.Vector3(),acc=new T.Vector3(),up=new T.Vector3();
const baseDist=()=>Math.max(12,10.8*innerHeight/innerWidth);
function reset(){drone.position.set(HOME.x,HOME.y,HOME.z);vel.set(0,0,0);heading=HOME.h;yawRate=roll=rollV=tip=tipV=yaw=camA=0;pitch=.12;fly=false;dist=baseDist();gPitch=0;if(lock){setType(null);setLock(null)}}
reset();
try{const st=JSON.parse(localStorage.getItem('hv_state')||'null');if(st){drone.position.set(st.x||0,st.y||0,st.z||0);heading=st.h||0;cfg.night=!!st.n;applyDayNight()}}catch(e){}
function saveState(){try{localStorage.setItem('hv_state',JSON.stringify({x:drone.position.x,y:drone.position.y,z:drone.position.z,h:heading,n:cfg.night}))}catch(e){}}
setInterval(saveState,5000);addEventListener('beforeunload',saveState);

let down=null;
cvs.onpointerdown=e=>{cvs.setPointerCapture(e.pointerId);down={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,moved:false}};
cvs.onpointermove=e=>{if(!down||e.pointerId!==down.id)return;
  if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>10)down.moved=true;
  if(down.moved&&!lock)heading+=(e.clientX-down.last)*.005;
  down.last=e.clientX};
cvs.onpointerup=e=>{if(down&&e.pointerId===down.id){if(!down.moved)pick(e.clientX,e.clientY);down=null}};
cvs.onpointercancel=()=>down=null;
onkeydown=e=>{keys[e.code]=1;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()};
onkeyup=e=>{keys[e.code]=0};
function stick(id){const J=$(id),K=J.querySelector('i'),o={x:0,y:0};let pid=null;
  const move=e=>{if(e.pointerId!==pid)return;const r=J.getBoundingClientRect();let x=(e.clientX-r.left-60)/45,y=(e.clientY-r.top-60)/45;const l=Math.max(1,Math.hypot(x,y));o.x=x/l;o.y=y/l;K.style.transform=`translate(${o.x*38}px,${o.y*38}px)`};
  J.onpointerdown=e=>{pid=e.pointerId;J.setPointerCapture(pid);move(e)};J.onpointermove=move;
  J.onpointerup=J.onpointercancel=J.onlostpointercapture=()=>{pid=null;o.x=o.y=0;K.style.transform=''};return o}
const L=stick('jl'),Rt=stick('jr');

$('fx').style.display='block';C.fov=75;C.updateProjectionMatrix();
$('bScan').onclick=()=>{scanOn=!scanOn;$('bScan').classList.toggle('on',scanOn);waveWait=0;
  if(!scanOn){setType(null);setLock(null);waveR=-1;wave.visible=false;things.forEach(o=>o.hit=0)}};
$('bReset').onclick=()=>{reset();try{localStorage.removeItem('hv_state')}catch(e){}toast('Скинуто')};
onresize=()=>{C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix();R.setSize(innerWidth,innerHeight);resizePip()};

function readPad(){
  let pads=[];try{pads=navigator.getGamepads?navigator.getGamepads():[]}catch(e){}
  for(const gp of pads){if(!gp)continue;
    const ax=gp.axes[0]||0,ay=gp.axes[1]||0,ly=gp.axes[2]||0,lx=gp.axes[3]||0;
    const b=gp.buttons;
    return {side:ax,fwd:-ay,turn:lx,thr:-ly,boost:b[7]?.pressed?1:0,aim:b[0]?.pressed};
  }
  return null;
}

const cl=v=>Math.max(-1,Math.min(1,v)),k=(a,b)=>(keys[a]?1:0)-(keys[b]?1:0);
const clock=new T.Clock();let t=0,frames=0,time=0;
function pipDraw(t){if(!pipTarget||!pipTarget.locked)return;const o=pipTarget,r=$('pipWrap').getBoundingClientRect();if(r.width<10)return;
  const k=Math.max(10,Math.max(o.sz.x,o.sz.y,o.sz.z)*1.5),tp=o.g.position;
  pipCam.aspect=r.width/r.height;pipCam.updateProjectionMatrix();
  pipCam.position.set(tp.x+Math.cos(t*.5)*k,tp.y+o.sz.y*.5+k*.35+Math.sin(t*.4)*k*.12,tp.z+Math.sin(t*.5)*k);pipCam.lookAt(tp.x,tp.y+o.sz.y*.5,tp.z);
  const vy=innerHeight-r.bottom;R.setScissorTest(true);R.setViewport(r.left,vy,r.width,r.height);R.setScissor(r.left,vy,r.width,r.height);
  R.render(S,pipCam);R.setScissorTest(false);R.setViewport(0,0,innerWidth,innerHeight)}
$('bStart').onclick=()=>{toast(Mods.startSeq()?'Старт!':'Старт-девушка не расставлена в редакторе')};
$('bFlip').onclick=()=>{const f=localStorage.getItem('hv_flip')==='1'?'0':'1';try{localStorage.setItem('hv_flip',f)}catch(e){}bots.forEach(o=>{if(o.m&&o.m.rotation)o.m.rotation.y+=PI});toast('Мото развёрнуто')};
initWorld();
R.setAnimationLoop(()=>{
  const raw=clock.getDelta(),dt=Math.min(raw,.033);t+=dt;
  frames++;time+=raw;
  if(time>2){
    if(frames/time<45&&pr>.8){pr=Math.max(.8,pr-.25);R.setPixelRatio(pr)}
    if(frames/time>58&&pr<Math.min(devicePixelRatio,1.6)){pr=Math.min(devicePixelRatio,1.6,pr+.15);R.setPixelRatio(pr)}
    frames=time=0;
  }
  const pad=readPad();
  const boost=keys['KeyF']?1:(pad?.boost||0);
  let thr=cl((k('Space','ShiftLeft')-L.y)+(pad?-pad.thr:0));
  let turn=cl((k('KeyE','KeyQ')+L.x)+(pad?pad.turn:0));
  const fwd=cl((k('KeyW','KeyS')-Rt.y)+(pad?pad.fwd:0));
  const side=cl((k('KeyD','KeyA')+Rt.x)+(pad?pad.side:0));
  aiming=keys['KeyT']||!!(pad&&pad.aim);
  if(thr||turn||fwd||side||boost)fly=true;

  /* ===== утримання цілі: лише поворот камери, дрон сам не летить ===== */
  locking=false;
  let wantPitch=-tip;
  nearest();
  if(lock){
    const to=center(lock).sub(drone.position);
    let dy=Math.atan2(to.x,to.z)-heading;dy=Math.atan2(Math.sin(dy),Math.cos(dy));
    heading+=dy*(1-Math.exp(-9*dt));
    wantPitch=Math.atan2(to.y,Math.hypot(to.x,to.z));
    locking=Math.abs(dy)>.08;
  }
  gPitch+=(wantPitch-gPitch)*(1-Math.exp(-9*dt));

  const SENS=cfg.sens;
  /* ручне управління — тільки якщо не в авто-режимі */
  tipV+=((fwd*.65*SENS-tip)*38-tipV*9)*dt;tip+=tipV*dt;
  rollV+=((side*.65*SENS-roll)*38-rollV*9)*dt;roll+=rollV*dt;
  yawRate+=((lock?0:-turn*2.8)-yawRate)*(1-Math.exp(-6*dt));heading+=yawRate*dt;
  drone.rotation.set(tip,heading,roll);
  up.set(0,1,0).applyQuaternion(drone.quaternion);

  const maxPower=G*8;
  const lift=Math.max(0,G+(thr*5*VS-vel.y)*4.5+boost*2.5);
  const power=Math.min(lift/Math.max(.5,up.y),maxPower);
  acc.copy(up).multiplyScalar(power);acc.y-=G;
  const horiz=new T.Vector3(-side*8*AS,0,(fwd*10+boost*8)*AS).applyQuaternion(drone.quaternion);
  acc.x+=horiz.x;acc.z+=horiz.z;
  acc.x-=vel.x*(.22+Math.abs(vel.x)*.012/AS);
  acc.z-=vel.z*(.22+Math.abs(vel.z)*.012/AS);
  vel.addScaledVector(acc,dt);
  const MAXSP=cfg.maxSpeed/3.6;
  const sp=vel.length();if(sp>MAXSP)vel.multiplyScalar(MAXSP/sp);
  const p=drone.position;

  things.forEach(o=>{bb(o);
    if(o.b.containsPoint(p)){const c=new T.Vector3();o.b.getCenter(c);
      const nrm=p.clone().sub(c);nrm.y=Math.max(.2,nrm.y);nrm.normalize();
      p.copy(c).addScaledVector(nrm,Math.max(o.b.max.x-o.b.min.x,o.b.max.z-o.b.min.z)*.6);
      const vn=vel.dot(nrm);if(vn<0)vel.addScaledVector(nrm,-vn*1.4);vel.multiplyScalar(.7)}});

  p.addScaledVector(vel,dt);if(window.District)District.hit(p);
  if(p.y<FLOOR){p.y=FLOOR;vel.y=Math.max(0,vel.y);vel.x*=.9;vel.z*=.9}
  if(p.y>900){p.y=900;vel.y=Math.min(0,vel.y)}
  C.position.copy(p);
  C.rotation.set(gPitch,heading+Math.PI,lock?0:-roll,'YXZ');
  const spN=Math.min(1,sp/MAXSP);C.fov=75+spN*22;C.updateProjectionMatrix();C.updateMatrixWorld();

  sky.position.copy(p);sky.userData.update(t);Mods.tick(t,dt,C,R);if(lock&&hiBox.visible){bb(lock).getCenter(V3);bb(lock).getSize(BBS);hiBox.position.copy(V3);hiBox.scale.copy(BBS)}

  pulse(dt);updateRoute(t);walk(t,dt);updateTracks();



  let hudTxt='Висота '+(p.y-FLOOR).toFixed(1)+' м   Швидкість '+(Math.hypot(vel.x,vel.z)*3.6).toFixed(0)+' км/год';
  if(lock)hudTxt+='   │  ◆ '+lock.name+' · '+lock.g.position.distanceTo(p).toFixed(0)+' м';
  $('hud').textContent=hudTxt;
  updateSound(Math.min(1,power/G/2+boost*.3),sp);
  R.render(S,C);pipDraw(t);
  hud(t);effects(t);
});
})();
