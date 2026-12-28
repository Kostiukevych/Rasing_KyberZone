
let NB=1;const CR={on:false,spin:0,roll:0},HUDX={bots:[],items:[],mode:0,top:0};
const $=id=>document.getElementById(id),PI=Math.PI,cl=(x,a,b)=>Math.max(a,Math.min(b,x));
const LS={g(k,d){try{const x=localStorage.getItem(k);return x===null?d:x}catch(e){return d}},s(k,x){try{localStorage.setItem(k,x)}catch(e){}}};
const ft=q=>{const m=Math.floor(q/60);return m+':'+(q-m*60).toFixed(1).padStart(4,'0')};
function flash(m){$('hint').textContent=m;clearTimeout(flash.t);flash.t=setTimeout(()=>{if($('hint').textContent==m)$('hint').textContent=''},3500)}
/* чіткість за «бюджетом пікселів»: однаково добре на телефоні, планшеті й ПК */
const pxr=q=>{const[B,M,F]=q==='low'?[9e5,1,.6]:q==='high'?[3.7e6,2,1]:[2.1e6,1.6,.8];return Math.max(F,Math.min(devicePixelRatio||1,M,Math.sqrt(B/Math.max(1,innerWidth*innerHeight))))};
const R=new THREE.WebGLRenderer({antialias:LS.g('ht_q','mid')!=='low'&&devicePixelRatio<1.5,powerPreference:'high-performance'});R.setPixelRatio(pxr(LS.g('ht_q','mid')));document.body.prepend(R.domElement);
const S=new THREE.Scene();R.setClearColor(0x04030f);R.autoClear=false;S.fog=new THREE.Fog(0x04030f,300,3800);
const C=new THREE.PerspectiveCamera(70,1,.25,3800);S.add(C);
S.add(new THREE.HemisphereLight(0xaab6ff,0x2a2a5a,.9));
const dl=new THREE.DirectionalLight(0xffffff,1);dl.position.set(21,70,-69);S.add(dl);
/* земля и космос (assets/js/track.js, assets/js/sky.js) */
Track.ground(THREE,S);const sky=SpaceSky.create(THREE,R);S.add(sky);let BY=0,BR=0;
// ---- трасса (assets/js/track.js) ----
const TK=Track.build(THREE,S),{curve,N,W,P,nd,ni}=TK;
const WU=[];WU.push((t,dt)=>{window.Mods&&Mods.tick(t,dt,C,R)});
try{(window.City?City.loadGame(THREE,S,{TK,S}):Promise.resolve()).catch(e=>console.warn('city',e)).then(()=>{try{GRID.load().then(()=>Mods.gantry(TK,S)).then(()=>GRID.gate()).catch(e=>console.warn(e)).then(()=>{const w=setInterval(()=>{if(!window.VEH)return;clearInterval(w);try{R.compile(S,C)}catch(e){}setTimeout(()=>parent.postMessage({k:'ready'},'*'),800)},200)})}catch(e){console.warn('start',e)}})}catch(e){console.warn('city',e)}
// ---- транспорт ----
const rig=new THREE.Group();rig.rotation.order='YXZ';S.add(rig);
const hold=new THREE.Group();rig.add(hold);
let flip=LS.g('ht_flip','1')==='1',tp=+LS.g('ht_cam','0'),cd=2.3,tpk=0,model=null,mixer=null,yaw=0,pit=0,seat=new THREE.Vector3(0,1.6,0),clips=[],idleA=null,moveA=null;
const silver=new THREE.MeshStandardMaterial({color:0xaeb8c8,metalness:.3,roughness:.4});
function fit(auto){if(!model)return;
 rig.updateMatrixWorld(true);parts.forEach(q=>{q.par.attach(q.m);rig.remove(q.pv)});parts.length=0;
 const sp=rig.position.clone(),sr=rig.rotation.clone();rig.position.set(0,0,0);rig.rotation.set(0,0,0);
 hold.scale.setScalar(1);hold.position.set(0,0,0);hold.rotation.set(pit,yaw,0);rig.updateMatrixWorld(true);
 let b=new THREE.Box3().setFromObject(hold),sz=b.getSize(new THREE.Vector3());
 if(auto){yaw=(sz.x>sz.z?-PI/2:0)+(flip?PI:0);hold.rotation.set(pit,yaw,0);rig.updateMatrixWorld(true);b.setFromObject(hold);b.getSize(sz)}
 hold.scale.setScalar(1.9/Math.max(sz.x,sz.y,sz.z));rig.updateMatrixWorld(true);
 b.setFromObject(hold);const c=b.getCenter(new THREE.Vector3()),bs=b.getSize(new THREE.Vector3()),L=Math.max(bs.x,bs.z);
 hold.position.set(-c.x,.035-b.min.y,-c.z);seat.set(0,.035+.83*bs.y+.32,-.2*L);
 // Небольшое заглубление колеса в покрытие: убирает визуальный зазор над дорогой.
 scanModel(bs);const GROUND_SINK=.12;hold.position.y-=GROUND_SINK;seat.y-=GROUND_SINK;rig.position.copy(sp);rig.rotation.copy(sr);rig.updateMatrixWorld(true);const M=(x,y,z)=>rig.worldToLocal(model.localToWorld(new THREE.Vector3(x,y,z))),sc=hold.scale.x;holoW.position.set(0,seat.y-.46,seat.z-.71);const k=flip?-1:1;if(model.userData.glb)while(arms.children.length)arms.remove(arms.children[0]);else buildArms({a:M(-.385*k,.47,.175*k),b:M(-.385*k,.47,-.175*k),rad:.03*sc,len:.11*sc});try{buildPods(bs,seat)}catch(e){console.warn(e)}}
const WH={r:.33,z:.5,w:.11},parts=[];
const tread=new THREE.Group();rig.add(tread);
function scanModel(bs){
 const pts=[],q=new THREE.Vector3();
 model.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position,st=Math.max(1,Math.floor(p.count/6000));
  for(let i=0;i<p.count;i+=st){q.fromBufferAttribute(p,i);if(m.isSkinnedMesh)m.boneTransform(i,q);q.applyMatrix4(m.matrixWorld);pts.push(q.clone())}});
 if(!pts.length)return;
 let top=-1e9,hz=1e9,rz=-1e9,ry=.33,w=.05;
 pts.forEach(p=>top=Math.max(top,p.y));
 pts.forEach(p=>{if(p.y>top-.3&&Math.abs(p.x)<.25)hz=Math.min(hz,p.z);if(p.y<bs.y*.55&&Math.abs(p.x)<.2&&p.z>rz){rz=p.z;ry=p.y}});
 seat.set(0,top+.08,Math.min(seat.z,hz-.14));
 WH.r=cl(ry-.035,.18,.55);WH.z=rz-WH.r;
 {let low=1e9;pts.forEach(p=>low=Math.min(low,p.y));let a=1e9,b=-1e9;pts.forEach(p=>{if(p.y<low+.006){a=Math.min(a,p.z);b=Math.max(b,p.z)}});
  const cz=(a+b)/2,bin=new Map();pts.forEach(p=>{const k=Math.round((p.z-cz)/.03),y=p.y-low;if(!bin.has(k)||y<bin.get(k))bin.set(k,y)});
  const rs=[];bin.forEach((y,k)=>{const d=Math.abs(k*.03);if(d>.09&&d<.4&&y>.012&&y<d)rs.push((d*d+y*y)/(2*y))});rs.sort((m,n)=>m-n);
  WH.z=cz;if(rs.length>2)WH.r=cl(rs[rs.length>>1],.18,.7)}
 pts.forEach(p=>{if(p.y<.14&&Math.abs(p.z-WH.z)<.15)w=Math.max(w,Math.abs(p.x))});WH.w=cl(w*2,.08,.3);
 /* синій (MotoDeva): протектор ховався всередині колеса — беремо зовнішній радіус і малюємо завжди */
 const deva=/MotoDeva/.test(location.search);
 if(deva){let low=1e9;pts.forEach(p=>low=Math.min(low,p.y));const rs=[];pts.forEach(p=>{const ay=low+WH.r,d=Math.hypot(p.y-ay,p.z-WH.z);if(p.y<ay&&Math.abs(p.x)<.2&&d<WH.r*1.35)rs.push(d)});
  rs.sort((a,b)=>a-b);if(rs.length>20)WH.r=cl(Math.max(WH.r,rs[Math.floor(rs.length*.97)]),.18,.7)}
 // отдельные колёса в модели крутим сами, иначе рисуем бегущий протектор
 parts.length=0;const found=[];model.traverse(m=>{if(/wheel|tire|tyre|rim|koles|колес/i.test(m.name)&&!found.some(f=>f.getObjectById(m.id)))found.push(m)});
 found.forEach(m=>{const c=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()),pv=new THREE.Group();pv.position.copy(c);rig.worldToLocal(pv.position);rig.add(pv);
  const par=m.parent;rig.updateMatrixWorld(true);pv.attach(m);parts.push({pv,m,par})});
 while(tread.children.length)tread.remove(tread.children[0]);placeTread();
 if(!parts.length||deva){const g=new THREE.BoxGeometry(WH.w*.42,.008,.035),mt=new THREE.MeshBasicMaterial({color:0x7a5cff});
  for(let i=0;i<18;i++){const a=i/18*PI*2;if(Math.cos(a)<-.72)continue;[-1,1].forEach(k=>{const m=new THREE.Mesh(g,mt),o=new THREE.Group();o.rotation.x=a;m.position.set(k*WH.w*.21,WH.r+.004,0);m.rotation.y=k*.6;o.add(m);tread.add(o)})}}
}
// подгонка протектора ползунками из меню
function placeTread(){const k=+$('tr').value/100,y=.035+WH.r-.12+(+$('ty').value)/100;tread.position.set(0,y,WH.z+(+$('tz').value)/100+(/MotoDeva/.test(location.search)?.05:0))/* синій: трохи назад */;tread.scale.set(1,k,k)}
['tr','tz','ty'].forEach(id=>{$(id).value=LS.g('ht_'+id,$(id).value);$(id).oninput=()=>{LS.s('ht_'+id,$(id).value);placeTread()}});
// дым из-под колеса
const smT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(235,235,240,.9)');g.addColorStop(1,'rgba(225,225,230,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const smoke=[];for(let i=0;i<70;i++){const p=new THREE.Sprite(new THREE.SpriteMaterial({map:smT,transparent:true,depthWrite:false,opacity:0}));p.visible=false;p.renderOrder=70;S.add(p);smoke.push({p,l:0,v:new THREE.Vector3()})}
let smI=0,smA=0;
function wheelFx(dt){
 const sp=Math.abs(v),gas=sit&&inp.g,burn=gas&&sp<16,drift=sit&&sp>8&&(sl>.15||((inp.l||inp.r)&&sp>22)),brk=sit&&inp.b&&sp>12;
 const w=(burn?16:Math.min(sp/WH.r,16))*(v<0?-1:1)*dt;
 tread.rotation.x-=w;parts.forEach(o=>o.pv.rotation.x-=w);
 smA+=burn||drift||brk?dt*(burn?40:30):0;
 while(smA>=1){smA--;const o=smoke[smI++%smoke.length];o.l=1;o.p.visible=true;
  o.p.position.set((Math.random()-.5)*WH.w*2,.1,WH.z+.12);rig.localToWorld(o.p.position);
  o.v.set((Math.random()-.5)*1.6+Math.sin(h)*1.5,.5+Math.random()*.7,(Math.random()-.5)*1.6+Math.cos(h)*1.5)}
 smoke.forEach(o=>{if(o.l<=0)return;o.l-=dt*.9;o.p.position.addScaledVector(o.v,dt);o.p.scale.setScalar(.25+(1-o.l)*1.6);o.p.material.opacity=Math.max(0,o.l)*.6;if(o.l<=0)o.p.visible=false})}
function setModel(o,auto){parts.forEach(q=>{rig.remove(q.pv)});parts.length=0;if(model)hold.remove(model);model=o;hold.add(o);
 o.traverse(m=>{if(!o.userData.glb&&m.isMesh&&![].concat(m.material||[]).some(x=>x&&x.map))m.material=silver});brighten(o);
 mixer=new THREE.AnimationMixer(o);clips=o.animations.slice();fit(auto);pick();
 $('info').textContent='Модель завантажено, анімацій: '+clips.length}
const FL=new THREE.FBXLoader();
/* мото трохи світиться власними кольорами, щоб не тонуло в темряві (без нових джерел світла — безкоштовно для кадрів) */
function brighten(o){o.traverse(m=>{if(!m.isMesh)return;[].concat(m.material).forEach(x=>{if(!x||!x.emissive||x.userData.br)return;x.userData.br=1;
 if(x.map){if(!x.emissiveMap){x.emissiveMap=x.map;x.emissive.set(0xffffff);x.emissiveIntensity=.5}}else if(!x.emissiveMap){x.emissive.copy(x.color);x.emissiveIntensity=.4}
 if(x.metalness!==undefined)x.metalness=Math.min(x.metalness,.15);x.needsUpdate=true})});return o}
async function parseModel(buf,name,path){
 if(!/\.(glb|gltf)$/i.test(name))return brighten(FL.parse(buf,path||''));
 if(!THREE.GLTFLoader)throw new Error('немає GLTFLoader — потрібен інтернет');
 const L=new THREE.GLTFLoader();if(THREE.DRACOLoader){const d=new THREE.DRACOLoader();d.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/');L.setDRACOLoader(d)}
 const g=await new Promise((ok,no)=>L.parse(buf,path||'',ok,no)),o=g.scene;o.animations=g.animations;
 o.traverse(m=>{if(m.isMesh){m.frustumCulled=false;[].concat(m.material).forEach(x=>{[x.map,x.emissiveMap].forEach(q=>{if(q){q.encoding=THREE.LinearEncoding;q.needsUpdate=true}});if(x.metalness!==undefined)x.metalness=Math.min(x.metalness,.3)})}});
 o.userData.glb=true;return brighten(o)}
$('fl').onclick=()=>{flip=!flip;LS.s('ht_flip',flip?'1':'0');yaw+=PI;fit()};
const T3=()=>tp==1||tp==2;let lowK=0;
const vl=()=>$('vw').textContent=['👁 1-ша особа','👁 3-тя близько','👁 3-тя далі','👁 1-ша нижче'][tp];vl();
$('eh').value=LS.g('ht_eh',$('eh').value);$('eh').oninput=()=>LS.s('ht_eh',$('eh').value);
$('vw').onclick=()=>{tp=({0:3,3:1,1:2,2:0})[tp]||0;LS.s('ht_cam',tp);vl();ly=lp=0;applyHudSize()};
$('ry').onclick=()=>{yaw+=PI/2;fit()};$('rp').onclick=()=>{pit+=PI/2;fit()};

// ---- анимации ----
function refresh(){const s=$('sel');s.length=1;clips.forEach((c,i)=>s.add(new Option(c.name,i)))}
function pick(){refresh();if(!mixer)return;mixer.stopAllAction();idleA=moveA=null;
 const id=clips.find(c=>/idle|stand|stay|rest/i.test(c.name)),mv=clips.find(c=>c!==id&&/run|move|drive|ride|go|walk|forward|wheel|roll/i.test(c.name))||clips.find(c=>c!==id);
 if(id)idleA=mixer.clipAction(id);if(mv)moveA=mixer.clipAction(mv);[idleA,moveA].forEach(a=>a&&a.play())}
$('sel').onchange=()=>{const i=+$('sel').value;if(i<0){pick();return}mixer.stopAllAction();idleA=moveA=null;mixer.clipAction(clips[i]).reset().play()};
$('fv').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{setModel(await parseModel(await f.arrayBuffer(),f.name),true)}catch(x){$('info').textContent='Помилка: '+x.message}};
$('fa').onchange=async e=>{let n=0;for(const f of e.target.files){try{const o=await parseModel(await f.arrayBuffer(),f.name),nm=f.name.replace(/\.(fbx|glb|gltf)$/i,'');
 o.animations.forEach(c=>{c.name=o.animations.length>1?nm+':'+c.name:nm;clips.push(c);n++})}catch(x){$('info').textContent='Помилка: '+x.message}}
 pick();$('info').textContent='Додано анімацій: '+n+' (усього '+clips.length+')'};
$('mb').onclick=()=>{const m=$('menu');m.style.display=m.style.display=='flex'?'none':'flex'};

// ---- управление ----
const inp={g:0,b:0,l:0,r:0,n:0},kd={};
let ly=0,lp=0,lk=null,md=null,ph=0,wp=0,px=0,pz=0,hs='',js=null,jx=0,jy=0;
const joy=$('joy'),jk=$('jk'),bnb=$('bn');
let lkT=-99;const TUNE={ch:0,cz:0,cf:0,d3:0,h3:0,zm:1};
function look(dx,dy){lkT=t;if(sit){ly=T3()?ly-dx*.006:cl(ly-dx*.005,-3.1,3.1);lp=cl(lp-dy*.004,-.6,.9)}else{ph-=dx*.006;wp=cl(wp-dy*.004,-1.2,1.2)}}
function joyShow(x,y){joy.classList.add('act');joy.style.left=(x-70)+'px';joy.style.top=(y-70)+'px';joy.style.bottom='auto'}
function joyMove(x,y){if(!js)return;const dx=x-js.x,dy=y-js.y,l=Math.hypot(dx,dy),R0=56,m=Math.min(l,R0)/R0;
 if(l>0&&m>.1){jx=dx/l*m;jy=-dy/l*m}else{jx=jy=0}
 jk.style.transform='translate('+(dx/(l||1)*Math.min(l,R0))+'px,'+(dy/(l||1)*Math.min(l,R0))+'px)'}
function joyEnd(){js=null;jx=jy=0;jk.style.transform='';joy.classList.remove('act');joy.style.left=joy.style.top=joy.style.bottom=''}
function tu(ev){const on={g:0,b:0,l:0,r:0,n:0};for(const q of ev.touches){const el=document.elementFromPoint(q.clientX,q.clientY),b=el&&el.closest&&el.closest('[data-k]');if(b)on[b.dataset.k]=1}Object.assign(inp,on)}
['touchstart','touchmove','touchend','touchcancel'].forEach(n=>addEventListener(n,ev=>{
 const tg=ev.target,cv=tg===R.domElement,pd=tg.closest&&tg.closest('[data-k]');
 if((cv||pd)&&ev.cancelable&&n!='touchend')ev.preventDefault();
 for(const q of ev.changedTouches){
  if(n=='touchstart'){
   if(cv){if(!sit&&!js&&q.clientX<innerWidth*.45){js={id:q.identifier,x:q.clientX,y:q.clientY};joyShow(q.clientX,q.clientY)}
    else if(!lk)lk={id:q.identifier,x:q.clientX,y:q.clientY}}}
  else if(js&&q.identifier==js.id){if(n=='touchmove')joyMove(q.clientX,q.clientY);else joyEnd()}
  else if(lk&&q.identifier==lk.id){if(n=='touchmove'){look(q.clientX-lk.x,q.clientY-lk.y);lk.x=q.clientX;lk.y=q.clientY}else lk=null}}
 tu(ev)},{passive:false}));
document.querySelectorAll('[data-k]').forEach(e=>{e.oncontextmenu=v=>v.preventDefault();
 e.addEventListener('pointerdown',v=>{if(v.pointerType=='mouse')inp[e.dataset.k]=1});
 e.addEventListener('pointerup',v=>{if(v.pointerType=='mouse')inp[e.dataset.k]=0})});
R.domElement.addEventListener('pointerdown',v=>{if(v.pointerType=='mouse')md={x:v.clientX,y:v.clientY}});
addEventListener('pointermove',v=>{if(md&&v.pointerType=='mouse'){look(v.clientX-md.x,v.clientY-md.y);md={x:v.clientX,y:v.clientY}}});
addEventListener('pointerup',()=>md=null);
const km={KeyW:'g',ArrowUp:'g',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',ShiftLeft:'n',ShiftRight:'n',Space:'n'};
addEventListener('keydown',e=>{kd[e.code]=1;if(km[e.code])inp[km[e.code]]=1;if(e.code=='Space')e.preventDefault();if(e.code=='Enter')tog()});
addEventListener('keyup',e=>{kd[e.code]=0;if(km[e.code])inp[km[e.code]]=0});
addEventListener('blur',()=>{for(const k in kd)kd[k]=0;for(const k in inp)inp[k]=0});
var sit=false,blend=0;
function tog(){if(!sit){if(Math.hypot(px-rig.position.x,pz-rig.position.z)>4.5)return;sit=true;v=0;Vx=Vz=0;ly=lp=0;joyEnd()}
 else{if(Math.abs(v)>2){hs='Зупинись, щоб вийти';$('hint').textContent=hs;return}sit=false;v=0;Vx=Vz=0;px=rig.position.x-Math.cos(h)*1.7;pz=rig.position.z+Math.sin(h)*1.7;ph=h;wp=0;for(const k in inp)inp[k]=0}
 document.body.classList.toggle('sit',sit);$('sb').textContent=sit?'ВИЙТИ':'СІСТИ';sfx(sit)}
$('sb').onclick=tog;

// ---- голо-экран ----
const HC=$('hud'),hx=HC.getContext('2d');
const holoW=new THREE.Object3D();rig.add(holoW);
const lc=new THREE.PerspectiveCamera(),qb=new THREE.Quaternion(),qh=new THREE.Quaternion();
const V=(x,y,z)=>new THREE.Vector3(x,y,z),std=c=>new THREE.MeshStandardMaterial({color:c,metalness:.2,roughness:.55});
const mSil=std(0xdfe3e8),mGlove=std(0x1d2c47),mSleeve=std(0x2d5b9c),mGlow=new THREE.MeshBasicMaterial({color:0x6cc6ff});
function limb(a,b,r,m){const d=b.clone().sub(a),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.85,d.length(),12),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
function ell(m,x,y,z,sx,sy,sz){const o=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o}
function ik(S,W,l1,l2,pole){const d=W.clone().sub(S),D=Math.min(d.length(),l1+l2-.001),n=d.normalize(),a=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-a*a)),pv=pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))).normalize();return S.clone().add(n.multiplyScalar(a)).add(pv.multiplyScalar(h))}
const arms=new THREE.Group();arms.visible=false;rig.add(arms);
function buildArms(G){while(arms.children.length)arms.remove(arms.children[0]);const r=G.rad,f=r/.061;
 [G.a,G.b].forEach(P=>{const s=P.x<0?-1:1;
  arms.add(ell(mGlove,P.x,P.y+r*.45,P.z+r+.03*f,.058*f,.036*f,.05*f));
  for(let k=0;k<4;k++){const x=P.x+(k-1.5)*.027*f;arms.add(ell(mGlove,x,P.y+r*.3,P.z-r-.004*f,.0125*f,.032*f,.017*f));arms.add(ell(mGlove,x,P.y-r*.8,P.z-r*.4,.0125*f,.012*f,.022*f))}
  arms.add(ell(mGlove,P.x-s*.055*f,P.y+r*1.05,P.z+.005*f,.02*f,.015*f,.032*f));
  const gl=new THREE.Mesh(new THREE.BoxGeometry(.05*f,.004,.05*f),mGlow);gl.position.set(P.x,P.y+r*.45+.034*f,P.z+r+.03*f);arms.add(gl);
  const W=V(P.x,P.y+r*.9,P.z+r+.1*f),S=V(s*.21,seat.y-.2,seat.z+.12),E=ik(S,W,.4,.42,V(s,-.6,.1));
  arms.add(limb(S,E,.052,mSleeve));arms.add(limb(E,W,.043,mSleeve));arms.add(limb(E.clone().lerp(W,.8),W,.048,mSil))})}
// ---- голо-панель (картинка + живые данные) ----
const PI_=new Image();PI_.src=window.PANEL_SRC;
const hud=HC;let PK=1024/1744,bg=null,bat=1,bpi=null;
function sharp(){const w=Math.min(LS.g('ht_q','mid')==='low'?900:1300,Math.round((hud.clientWidth||400)*Math.min(devicePixelRatio||1,LS.g('ht_q','mid')==='low'?1.25:2))),h=Math.round(w*716/1744);
 if(bg&&hud.width===w&&hud.height===h)return;hud.width=w;hud.height=h;PK=w/1744;
 let c=PI_,cw=1760,ch=880;while(cw*.5>1760*PK){const n=document.createElement('canvas');n.width=cw>>1;n.height=ch>>1;const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);c=n;cw=n.width;ch=n.height}
 bg=c}
// размер панели 0..3: в 3-м лице — экранный HUD, в 1-м — голо-панель на байке
let hSzTP=cl(parseInt(LS.g('ht_tp2','1'),10),0,3),hSzFP=cl(parseInt(LS.g('ht_fp6','1'),10),0,4);
const FPH=[.17,.22,.28,.35,.44]; // висота панелі в 1-й особі, частка екрана (5 ступенів)
// кнопки ± рядом с кнопкой вида (в #top)
const vwBtn=$('vw');
const hszBox=document.createElement('div');hszBox.id='hsz';
const btnM=document.createElement('button');btnM.type='button';btnM.id='hm';btnM.textContent='−';btnM.setAttribute('aria-label','Зменшити панель');
const btnP=document.createElement('button');btnP.type='button';btnP.id='hp';btnP.textContent='+';btnP.setAttribute('aria-label','Збільшити панель');
hszBox.appendChild(btnM);hszBox.appendChild(btnP);
// обертка: вид + ± горизонтально
const vwWrap=document.createElement('div');vwWrap.id='vwwrap';
vwBtn.parentNode.insertBefore(vwWrap,vwBtn);vwWrap.appendChild(vwBtn);vwWrap.appendChild(hszBox);
function hudSize(){return T3()?hSzTP:hSzFP}
function placeFP(){const w=Math.min(innerWidth*.92,innerHeight*FPH[isNaN(hSzFP)?1:hSzFP]*1744/716);
 hud.style.width=w+'px';hud.style.top=Math.max(56,innerHeight*.86-w*716/1744)+'px'}
function applyHudSize(){const s=hudSize();
 for(let i=0;i<4;i++){document.body.classList.toggle('hs'+i,i===s);hud.classList.toggle('hs'+i,i===s)}
 if(document.body.classList.contains('hudfp'))placeFP();myHud()}
/* власне місце й розмір спідометра зі сцени налаштування */
function myHud(){try{localStorage.removeItem('ht_sp')}catch(e){}} /* старий розмір зі сцени-макета більше не перекриває новий */
addEventListener('resize',()=>setTimeout(myHud,50));setTimeout(myHud,300);
function freeHud(){localStorage.removeItem('ht_sp');for(const k of['left','top','width','right','bottom','transform'])hud.style.removeProperty(k)}
function setHudSize(d){freeHud();if(T3()){hSzTP=cl(hSzTP+d,0,3);LS.s('ht_tp2',hSzTP)}else{hSzFP=cl((isNaN(hSzFP)?1:hSzFP)+d,0,4);LS.s('ht_fp6',hSzFP)}
 applyHudSize();flash('Розмір панелі: '+(hudSize()+1)+'/'+(T3()?4:5))}
btnP.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();setHudSize(1)},{passive:false});
btnM.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();setHudSize(-1)},{passive:false});
applyHudSize();

const A_V=[0,50,100,150,200,250,300,350,370],A_A=[90,161,186,210,246,281,317,342,372];
const spA=v=>{v=cl(v,0,370);let i=1;while(i<8&&v>A_V[i])i++;return(A_A[i-1]+(A_A[i]-A_A[i-1])*(v-A_V[i-1])/(A_V[i]-A_V[i-1]))*PI/180};
const DS=curve.getLength()/N;
function nextTurn(){const hd=i=>{const p=P[i%N],q=P[(i+1)%N];return Math.atan2(-(q.x-p.x),-(q.z-p.z))};
 for(let k=10;k<N/2;k+=10){const d=hd(ci+k+80)-hd(ci+k),a=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(a)>.42)return{m:k*DS/KW,s:a>0?-1:1}}return{m:0,s:0}}
function txt(s,X,Y,size,col,al){const x=hx;x.font='italic 700 '+size+'px system-ui,sans-serif';x.textAlign=al||'center';x.textBaseline='middle';x.fillStyle=col||'#fff';x.fillText(s,X,Y);x.shadowBlur=0}
function cover(X,Y,w,h,col){const x=hx;x.fillStyle=col||'#030d24';x.beginPath();x.roundRect?x.roundRect(X,Y,w,h,14):x.rect(X,Y,w,h);x.fill()}
function drawMap(){const x=hx;x.save();x.beginPath();[[1064,392],[1108,326],[1625,326],[1658,350],[1640,420],[1588,540],[1560,550],[1115,550]].forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.clip();
 x.fillStyle='#04163a';x.fillRect(1050,320,620,240);
 const fx=-Math.sin(h),fz=-Math.cos(h),rx=Math.cos(h),rz=-Math.sin(h),cx=1335,hz=318,K=150;
 const pr=(f,r)=>{const q=K/(f+K);return[cx+r*q*2.1,hz+212*q]};
 x.strokeStyle='rgba(40,140,255,.35)';x.lineWidth=2;
 for(let r=-900;r<=900;r+=90){const a=pr(-20,r),b=pr(900,r);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()}
 for(let f=0;f<900;f+=80){const y=pr(f,0)[1];x.beginPath();x.moveTo(1050,y);x.lineTo(1670,y);x.stroke()}
 const road=(w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.lineCap=x.lineJoin='round';x.beginPath();let on=false;
  for(let k=-20;k<1100;k+=8){const p=P[(ci+k+N)%N],dx=p.x-rig.position.x,dz=p.z-rig.position.z,f=dx*fx+dz*fz;if(f<-60||f>1100){on=false;continue}const q=pr(f,dx*rx+dz*rz);on?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);on=true}x.stroke()};
 road(30,'rgba(0,140,255,.4)');road(13,'#35d0ff');road(4,'#fff');
 marks(pr,fx,fz,rx,rz,11);
 x.fillStyle='#fff';x.shadowColor='#35d0ff';x.shadowBlur=18;x.beginPath();x.moveTo(1335,478);x.lineTo(1383,545);x.lineTo(1335,526);x.lineTo(1287,545);x.closePath();x.fill();x.shadowBlur=0;
 x.restore();x.drawImage(PI_,1544,412,70,128,1544,412,70,128)}
const dot=(X,Y,r,c)=>{hx.fillStyle=c;hx.beginPath();hx.arc(X,Y,r,0,7);hx.fill()};
/* боты и предметы на карте «от мото» */
function marks(pr,fx,fz,rx,rz,size){const put=(o,c,r)=>{const dx=o.x-rig.position.x,dz=o.z-rig.position.z,f=dx*fx+dz*fz;if(f<-40||f>900)return;const q=pr(f,dx*rx+dz*rz);dot(q[0],q[1],r,c)};
 HUDX.items.forEach(o=>put(o,o.c,size*.5));HUDX.bots.forEach((o,i)=>{const dx=o.x-rig.position.x,dz=o.z-rig.position.z,f=dx*fx+dz*fz;if(f<-40||f>900)return;const q=pr(f,dx*rx+dz*rz);botDot(q[0],q[1],size*1.6,i,o.off)})}
/* бот на карті: великий червоний кружок з номером */
function botDot(X,Y,r,i,off){dot(X,Y,r+3,'#fff');dot(X,Y,r,off?'#666':'#ff1744');hx.font='700 '+Math.round(r*1.5)+'px system-ui';hx.textAlign='center';hx.textBaseline='middle';hx.fillStyle='#fff';hx.fillText(i+1,X,Y+1)}
/* вид сверху: вся трасса */
const BB=(()=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;P.forEach(p=>{a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z)});return{x:(a+b)/2,z:(c+d)/2,w:b-a,h:d-c}})();
function topMap(poly,X,Y,w,hh){const x=hx;x.save();x.beginPath();poly.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.clip();
 x.fillStyle='#04163a';x.fillRect(X-200,Y-60,w+400,hh+120);
 const k=Math.min(w/BB.w,hh/BB.h)*.92,cx=X+w/2,cy=Y+hh/2,pr=o=>[cx+(o.x-BB.x)*k,cy+(o.z-BB.z)*k];
 x.lineJoin='round';[[12,'rgba(0,140,255,.45)'],[4,'#8fe8ff']].forEach(([lw,c])=>{x.lineWidth=lw;x.strokeStyle=c;x.beginPath();for(let i=0;i<N;i+=40){const q=pr(P[i]);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])}x.closePath();x.stroke()});
 const s=pr(P[0]);x.fillStyle='#fff';x.fillRect(s[0]-3,s[1]-10,6,20);
 HUDX.items.forEach(o=>{const q=pr(o);dot(q[0],q[1],2.5,o.c)});HUDX.bots.forEach((o,i)=>{const q=pr(o);botDot(q[0],q[1],11,i,o.off)});
 const q=pr(rig.position);x.translate(q[0],q[1]);x.rotate(-h);x.fillStyle='#7fff00';x.strokeStyle='#000';x.lineWidth=2;x.beginPath();x.moveTo(0,-27);x.lineTo(19,20);x.lineTo(0,9);x.lineTo(-19,20);x.closePath();x.fill();x.stroke();x.rotate(h);x.strokeStyle='#7fff00';x.lineWidth=4;x.beginPath();x.arc(0,0,33,0,7);x.stroke();x.font='700 30px system-ui';x.textAlign='center';x.textBaseline='middle';x.lineWidth=6;x.strokeStyle='#000';x.strokeText('Я',0,q[1]<Y+70?52:-50);x.fillText('Я',0,q[1]<Y+70?52:-50);x.restore()}
/* карта на месте нарисованного мото */
function centerMap(){const X=778,Y=464,w=214,hh=246,box=[[X+18,Y],[X+w-18,Y],[X+w,Y+18],[X+w,Y+hh-18],[X+w-18,Y+hh],[X+18,Y+hh],[X,Y+hh-18],[X,Y+18]],x=hx;
 if(HUDX.top)topMap(box,X,Y,w,hh);
 else{x.save();x.beginPath();box.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.clip();x.fillStyle='#04163a';x.fillRect(X,Y,w,hh);
  const fx=-Math.sin(h),fz=-Math.cos(h),rx=Math.cos(h),rz=-Math.sin(h),cx=X+w/2,K=150,pr=(f,r)=>{const q=K/(f+K);return[cx+r*q*1.7,Y+4+214*q]};
  const road=(lw,c)=>{x.strokeStyle=c;x.lineWidth=lw;x.lineCap=x.lineJoin='round';x.beginPath();let on=false;for(let k=-20;k<1100;k+=8){const p=P[(ci+k+N)%N],dx=p.x-rig.position.x,dz=p.z-rig.position.z,f=dx*fx+dz*fz;if(f<-60||f>1100){on=false;continue}const q=pr(f,dx*rx+dz*rz);on?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);on=true}x.stroke()};
  road(26,'rgba(0,140,255,.4)');road(10,'#35d0ff');road(3,'#fff');marks(pr,fx,fz,rx,rz,10);
  x.fillStyle='#7fff00';x.beginPath();x.moveTo(cx,Y+198);x.lineTo(cx+20,Y+236);x.lineTo(cx,Y+224);x.lineTo(cx-20,Y+236);x.closePath();x.fill();x.restore()}
 x.strokeStyle='#35d8ff';x.lineWidth=3;x.beginPath();box.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.stroke()}
/* нажатие по панели: стрелки — мото/карта, нажатие по карте — вид сверху */
function hudTap(X,Y){if(Y>455&&Y<730&&((X>650&&X<778)||(X>992&&X<1058)))HUDX.mode^=1;
 else if(HUDX.mode&&X>=778&&X<=992&&Y>=464&&Y<=712)HUDX.top^=1;
 else if(X>1060&&X<1660&&Y>320&&Y<555)HUDX.top^=1}
function drawHolo(kmh,t,nt,on){if(!PI_.complete||!PI_.naturalWidth)return;const x=hx;sharp();x.imageSmoothingQuality='high';
 x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,HC.width,HC.height);x.setTransform(PK,0,0,PK,-9*PK,-81*PK);x.drawImage(bg,0,0,1760,880);
 // шкала скорости
 const cx=428,cy=408;x.lineCap='butt';x.lineWidth=30;x.strokeStyle='#041535';x.beginPath();x.arc(cx,cy,184,PI/2,spA(370));x.stroke();
 x.strokeStyle=on?'#c8f6ff':'#19d8ff';const end=spA(kmh),st=7.5*PI/180;
 for(let a=PI/2;a<end;a+=st){x.beginPath();x.arc(cx,cy,184,a,Math.min(a+st*.82,end));x.stroke()}
 const g=x.createRadialGradient(cx,cy,30,cx,cy,166);g.addColorStop(0,'#020a1e');g.addColorStop(1,'#05204c');x.fillStyle=g;x.beginPath();x.arc(cx,cy,164,0,7);x.fill();
 txt(Math.round(kmh),cx,cy+2,154);txt('km/h',cx,cy+94,48,'#35d8ff');
 cover(624,392,84,78,'#030b20');txt('370',668,447,36,'#35d8ff');
 // заряд нитро и режим
 cover(802,212,112,58);txt(Math.ceil(bat*100)+'%',858,242,50);
 cover(916,214,132,52);for(let i=0;i<5;i++){const X=924+i*23;x.fillStyle=i<Math.ceil(bat*5-.001)?'#19d8ff':'#12305c';x.beginPath();x.moveTo(X,258);x.lineTo(X+19,220);x.lineTo(X+33,220);x.lineTo(X+14,258);x.fill()}
 cover(766,288,232,36);txt(bat<=0?'БАТАРЕЯ СІЛА':on?'NITRO MODE':'COMFORT MODE',882,306,28,on?'#6ff3ff':'#fff');
 const d=new Date();cover(784,354,196,72);txt(d.getHours()+':'+String(d.getMinutes()).padStart(2,'0'),882,390,64);
 cover(772,424,220,36,'#030b20');txt('ЗБИТО: '+(window.KILLS||0),882,442,34,'#7fff00');
 /* картинка мото вже є на панелі: назву поверх неї не пишемо */
 // навигатор
 HUDX.top?topMap([[1064,392],[1108,326],[1625,326],[1658,350],[1640,420],[1588,540],[1560,550],[1115,550]],1150,332,430,212):drawMap();
 if(HUDX.mode)centerMap();const n=nextTurn();
 cover(1222,200,108,110,'#04112c');x.strokeStyle=x.fillStyle='#fff';x.lineWidth=20;x.lineJoin='round';x.lineCap='butt';const s=n.s||0,m=1276;
 x.beginPath();if(s){x.moveTo(m-s*30,306);x.lineTo(m-s*30,238);x.lineTo(m+s*16,238)}else{x.moveTo(m,306);x.lineTo(m,240)}x.stroke();
 x.beginPath();if(s){x.moveTo(m+s*46,238);x.lineTo(m+s*10,208);x.lineTo(m+s*10,268)}else{x.moveTo(m,204);x.lineTo(m-30,244);x.lineTo(m+30,244)}x.fill();
 cover(1342,208,206,72,'#04112c');txt(n.s?Math.round(n.m/10)*10+' m':'прямо',1446,244,62);
 // до финиша и время круга
 cover(1230,576,132,52);txt(((N-ci)%N*DS/KW/1000).toFixed(1)+' km',1296,602,36);
 cover(1442,576,128,52);txt(lapT0>=0?ft(t-lapT0):'0:00.0',1505,602,36);
 }
// ---- руль перед камерой (1-е лицо) ----
const bar=new THREE.Group();bar.visible=false;C.add(bar);
const bm=(c,e)=>new THREE.MeshBasicMaterial({color:c});
const cyl=(r,l,c,x)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,16),bm(c));m.rotation.z=PI/2;m.position.x=x;return m};
const barIn=new THREE.Group();bar.add(barIn);
barIn.add(cyl(.014,.8,0xdfe6ee,0),cyl(.017,.16,0x2aa8ff,0));
[-1,1].forEach(k=>{barIn.add(cyl(.028,.15,0x151a26,k*.34),cyl(.032,.014,0x35d8ff,k*.258),cyl(.032,.02,0xdfe6ee,k*.424));
 const g=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),bm(0x2d5b9c));g.scale.set(.052,.038,.048);g.position.set(k*.335,.014,.012);barIn.add(g);
 const a=new THREE.Mesh(new THREE.CylinderGeometry(.03,.045,.34,12),bm(0x24497d));a.position.set(k*.38,-.13,.1);a.rotation.set(-.6,0,k*.4);barIn.add(a)});
const stem=new THREE.Mesh(new THREE.BoxGeometry(.07,.2,.05),bm(0x39435a));stem.position.y=-.11;barIn.add(stem);
function placeBar(){const d=.7,hh=d*Math.tan(C.fov*PI/360),hw=hh*C.aspect;bar.position.set(0,-hh*.56,-d);bar.scale.setScalar(Math.min(1.15,hw*.8/.43));barIn.rotation.set(.25,steer*.35,steer*.18)}
// ---- летающие турбины (в стиле байка, синяя подсветка, голубое пламя при нитро) ----
const podG=new THREE.Group();rig.add(podG);const pods=[];
const mPod=new THREE.MeshStandardMaterial({color:0xaeb8c8,metalness:.55,roughness:.28,side:2}),mPodD=new THREE.MeshStandardMaterial({color:0x14213a,metalness:.5,roughness:.5,side:2}),
 mBl=new THREE.MeshBasicMaterial({color:0x4fc3ff}),mTeth=new THREE.MeshBasicMaterial({color:0x6cc6ff,transparent:true,opacity:.55,depthWrite:false});
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(120,200,255,.7)');g.addColorStop(.6,'rgba(30,110,255,.22)');g.addColorStop(1,'rgba(0,60,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const FVS='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FFS=`varying vec2 vUv;uniform float uT,uK,uS,uCore;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1.,0.,0.)),f.x),mix(h3(i+vec3(0.,1.,0.)),h3(i+vec3(1.,1.,0.)),f.x),f.y),
 mix(mix(h3(i+vec3(0.,0.,1.)),h3(i+vec3(1.,0.,1.)),f.x),mix(h3(i+vec3(0.,1.,1.)),h3(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
void main(){float y=vUv.y,ang=vUv.x*6.2831853;
 vec3 q=vec3(cos(ang)*1.4,sin(ang)*1.4,y*3.4-uT*6.+uS);
 float n=n3(q)*.62+n3(q*2.4+7.)*.38,body=1.-y;
 float a=clamp(body*1.25+(n-.5)*.9,0.,1.);a=a*a*(3.-2.*a);a*=smoothstep(1.,.7,y);
 vec3 c=mix(vec3(.5,.06,1.),vec3(.2,.72,1.),clamp(body*1.1+(n-.5)*.5,0.,1.));
 c=mix(c,vec3(.92,.99,1.),uCore*clamp(body*body*n*2.2,0.,1.));
 gl_FragColor=vec4(c*(1.1+body*.6),a*uK);}`;
function mkFlame(r,seed,core,add){const g=new THREE.ConeGeometry(r,1,18,8,true);g.translate(0,.5,0);g.rotateX(PI/2);
 const m=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uK:{value:0},uS:{value:seed},uCore:{value:core}},vertexShader:FVS,fragmentShader:FFS,transparent:true,depthWrite:false,side:2,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=5;return o}
function mkPod(R,L,fl,seed){const g=new THREE.Group(),b=new THREE.Group();g.add(b);
 const holo=(c,o,w)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,wireframe:!!w,depthWrite:false,side:2});
 const mPod=holo(0xffffff,.75),mPodD=holo(0x2410a0,.6),mBl=holo(0x00b4ff,1),mWire=holo(0x8a20ff,.8,1);mPod.vertexColors=true;
 const prof=[[.9,-.5],[1,-.42],[1.12,-.2],[1,.1],[.82,.38],[.7,.5]].map(p=>new THREE.Vector2(p[0]*R,p[1]*L)),
  body=new THREE.Mesh(new THREE.LatheGeometry(prof,28),mPod);body.rotation.x=PI/2;b.add(body);
 {const G=body.geometry,p=G.attributes.position,cs=new Float32Array(p.count*3),c0=new THREE.Color(0x009dff),c1=new THREE.Color(0x8a14ff),c=new THREE.Color();
  for(let i=0;i<p.count;i++){c.copy(c0).lerp(c1,cl(p.getY(i)/L+.5,0,1));cs.set([c.r,c.g,c.b],i*3)}G.setAttribute('color',new THREE.BufferAttribute(cs,3))}const wr=new THREE.Mesh(body.geometry,mWire);wr.rotation.x=PI/2;wr.scale.setScalar(1.03);b.add(wr);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(R*.9,R*.08,8,32),mBl);ring.position.z=-L*.5;b.add(ring);
 const dk=new THREE.Mesh(new THREE.CircleGeometry(R*.88,24),mPodD);dk.position.z=-L*.22;b.add(dk);
 const fan=new THREE.Group();fan.position.z=-L*.3;
 for(let i=0;i<10;i++){const bl=new THREE.Mesh(new THREE.BoxGeometry(R*.2,R*.8,R*.03),mPodD),tip=new THREE.Mesh(new THREE.BoxGeometry(R*.2,R*.1,R*.04),mBl),w=new THREE.Group();
  bl.position.y=R*.48;tip.position.y=R*.86;bl.rotation.y=.5;w.add(bl);w.add(tip);w.rotation.z=i/10*PI*2;fan.add(w)}
 fan.add(new THREE.Mesh(new THREE.SphereGeometry(R*.2,10,8),mBl));b.add(fan);
 const ac=new THREE.Mesh(new THREE.TorusGeometry(R*1.1,R*.045,6,32),mBl);ac.position.z=-L*.05;b.add(ac);
 const nz=new THREE.Mesh(new THREE.TorusGeometry(R*.68,R*.07,8,24),mBl);nz.position.z=L*.5;b.add(nz);
 const F=new THREE.Group();F.position.z=L*.5;g.add(F);
 const f1=mkFlame(R*.62,seed,0,false),f2=mkFlame(R*.34,seed+3.3,1,true);F.add(f1);F.add(f2);
 const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:0xa35cff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));F.add(gs);
 return {g,fan,F,f1,f2,gs,fl}}
function buildPods(bs,st){while(podG.children.length)podG.remove(podG.children[0]);pods.length=0;
 const y0=.035,cfg=[];
 [-1,1].forEach(s=>cfg.push({s,x:s*(bs.x/2+.12),y:y0+bs.y*.45,z:bs.z/2+.16,R:.072,L:.42,fl:.7}));
 cfg.forEach((c,i)=>{const p=mkPod(c.R,c.L,c.fl,i*2.7);p.g.position.set(c.x,c.y,c.z);p.c=c;podG.add(p.g);
  const pad=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({map:glowT,color:0x9a55ff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8}));
  pad.rotation.x=-PI/2;pad.position.set(c.x,.06,c.z);pad.scale.setScalar(c.R*5);podG.add(pad);p.pad=pad;
  pods.push(p)})}
// искры из сопел при нитро (в мировых координатах — остаются шлейфом)
const SPK=160,spP=new Float32Array(SPK*3),spV=new Float32Array(SPK*3),spC=new Float32Array(SPK*3),spL=new Float32Array(SPK),spM0=new Float32Array(SPK);let spI=0,spAcc=0;
for(let i=0;i<SPK;i++)spP[i*3+1]=-999;
const spG=new THREE.BufferGeometry();spG.setAttribute('position',new THREE.BufferAttribute(spP,3));spG.setAttribute('color',new THREE.BufferAttribute(spC,3));
const spPts=new THREE.Points(spG,new THREE.PointsMaterial({size:.24,map:glowT,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));spPts.frustumCulled=false;S.add(spPts);
const _pv=new THREE.Vector3();
function podUpdate(dt){
 const thr=sit&&inp.g?1:0,spd=cl(Math.abs(v)/VN,0,1),th=Math.max(nk,.14+.16*thr+.22*spd);
 mTeth.opacity=.4+.2*Math.sin(t*6)+.35*nk;
 pods.forEach((p,i)=>{const c=p.c,bob=Math.sin(t*2.1+i*1.7)*.022+Math.sin(t*3.3+i)*.01;
  p.fan.rotation.z+=dt*(8+th*55+spd*20);
  p.g.position.y=c.y+bob;p.g.rotation.z=-lean*.25+Math.sin(t*1.7+i)*.03;p.g.rotation.x=-pt*2;
  const len=p.fl*(.08+.92*Math.pow(th,1.5))*(1+.07*Math.sin(t*37+i*3)),K=.4+.6*th,w=.6+.4*th;
  p.f1.scale.set(w,w,len);p.f2.scale.set(w,w,len*.62);
  [p.f1,p.f2].forEach(f=>{f.material.uniforms.uT.value=t;f.material.uniforms.uK.value=K});
  const gz=c.R*(1.6+3.2*th)*(1+.1*Math.sin(t*50+i));p.gs.scale.set(gz,gz,1);p.gs.material.opacity=.45+.55*th;
  p.pad.material.opacity=.35+.4*th+.1*Math.sin(t*5+i);p.pad.scale.setScalar(c.R*(4.5+1.2*Math.sin(t*2+i)+2*nk));
  if(nk>.2){spAcc+=dt*55*nk;
   while(spAcc>=1){spAcc--;const k=spI++%SPK;_pv.set(c.x,c.y+bob,c.z+c.L*.5+.1);rig.localToWorld(_pv);
    spP[k*3]=_pv.x;spP[k*3+1]=_pv.y;spP[k*3+2]=_pv.z;const sp=8+Math.random()*10;
    spV[k*3]=Math.sin(h)*sp+(Math.random()-.5)*3;spV[k*3+1]=(Math.random()-.5)*3;spV[k*3+2]=Math.cos(h)*sp+(Math.random()-.5)*3;
    spL[k]=spM0[k]=.45+Math.random()*.4}}});
 for(let k=0;k<SPK;k++){if(spL[k]>0){spL[k]-=dt;const f=Math.max(0,spL[k]/spM0[k]);
   spP[k*3]+=spV[k*3]*dt;spP[k*3+1]+=spV[k*3+1]*dt;spP[k*3+2]+=spV[k*3+2]*dt;spV[k*3]*=.985;spV[k*3+2]*=.985;
   spC[k*3]=.65*f;spC[k*3+1]=.45*f;spC[k*3+2]=f;if(spL[k]<=0)spP[k*3+1]=-999}}
 spG.attributes.position.needsUpdate=true;spG.attributes.color.needsUpdate=true}

function placeholderBike(){const g=new THREE.Group(),M=new THREE.MeshStandardMaterial({color:0xaeb8c8,metalness:.3,roughness:.4});
 const add=(geo,x,y,z,rx,rz)=>{const m=new THREE.Mesh(geo,M);m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(rz)m.rotation.z=rz;g.add(m)};
 add(new THREE.BoxGeometry(.28,.3,1.1),0,.55,0);[-.72,.72].forEach(z=>add(new THREE.CylinderGeometry(.34,.34,.14,20),0,.34,z,0,PI/2));
 add(new THREE.BoxGeometry(.7,.05,.05),0,.95,-.5);add(new THREE.BoxGeometry(.06,.7,.06),0,.62,-.62,.3);return g}
// пока нет своей модели — простая заглушка; свой .fbx грузится через меню (или положи assets/models/bike.fbx)
try{setModel(placeholderBike(),false);$('info').textContent='Заглушка. Меню → «Завантажити транспорт (.fbx)»'}catch(e){$('info').textContent='Помилка: '+e.message}
try{fetch('assets/models/bike.fbx').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{setModel(FL.parse(b,'assets/models/'),true);flash('Завантажено assets/models/bike.fbx')}).catch(()=>{})}catch(e){}
// ---- игра ----
const f0=P[1].clone().sub(P[0]);let h=Math.atan2(-f0.x,-f0.z),v=0,Vx=0,Vz=0,steer=0,lean=0,bk=0,sl=0,pt=0,aLong=0,t=0,fr=0,charging=false,nit=1,nOn=0,nLock=false,nk=0,nvL=-1;
rig.position.set(P[0].x,0,P[0].z);rig.rotation.y=h;px=P[0].x+Math.sin(h)*4.5;pz=P[0].z+Math.cos(h)*4.5;ph=h;
/* старт: пирамида 1-2-3; [вбок, назад] в метрах; игрок первый */
window.GRID={i:0,d:1,fresh:0,slots:[[0,0],[-5,9],[5,9],[-11,18],[0,18],[11,18]],
 ri(i){return(((i-this.i)*this.d)%N+N)%N},
 async load(){const l=await City.loadLayout(),g=City.defaults(TK,l.objs||[]).find(o=>o.t==='g');this.i=City.near(TK,g.x,g.z);this.d=g.rv?-1:1;this.reset()},
 reset(){const k=(this.i-this.d*Math.round(6/TK.ds)+N)%N,p=P[k],q=P[(k+this.d*3+N)%N];h=Math.atan2(-(q.x-p.x),-(q.z-p.z));const l=Math.hypot(q.x-p.x,q.z-p.z)||1,X=p.x+(q.z-p.z)/l*4,Z=p.z-(q.x-p.x)/l*4;rig.position.set(X,0,Z);rig.rotation.y=h;px=X+Math.cos(h)*4;pz=Z-Math.sin(h)*4;ph=h;v=0;Vx=Vz=0;this.fresh++},
 gate(){const G=Mods.gantry(TK,S);if(G)City.gantryAt(TK,G,this.i,this.d);const L=S.getObjectByName('sline');if(L){const j=(this.i+this.d*Math.round(4/TK.ds)+N)%N,a=P[j],b=P[(j+this.d*3+N)%N];L.position.set(a.x,TK.lf[j]+.07,a.z);L.rotation.set(0,Math.atan2(b.x-a.x,b.z-a.z),-Math.atan(TK.bk[j])*this.d,'YXZ')}}};
const clk=new THREE.Clock(),VC=250/3.6,VN=350/3.6,VM=VN,KW=1.6,GR=9.81,GRIP=14,LMAX=55*PI/180,qA=new THREE.Euler();
const FX=$('fx'),fc=FX.getContext('2d'),SL=[];for(let i=0;i<50;i++)SL.push({a:Math.random()*PI*2,s:Math.random(),w:.6+Math.random()});let fxOn=false;
let rsW=0,rsH=0;function rs(){rsW=innerWidth;rsH=innerHeight;R.setPixelRatio(pxr(LS.g('ht_q','mid'))*(window.DRS||1));R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix();FX.width=innerWidth>>1;FX.height=innerHeight>>1}addEventListener('resize',rs);addEventListener('orientationchange',()=>[150,500,1200].forEach(d=>setTimeout(rs,d)));rs();
// физика мотоцикла (скорость в м/с, мир растянут в KW раз)
let lapN=0,lapT0=-1,lapBest=parseFloat(LS.g('ht_best','0'))||0,ci=0,pci=-1,half=false,nvPrev=0;
function phys(dt,off){
 const fx=-Math.sin(h),fz=-Math.cos(h),rx=Math.cos(h),rz=-Math.sin(h);
 let vf=Vx*fx+Vz*fz,vl=Vx*rx+Vz*rz;
 const ib=sit&&inp.b,ig=sit&&inp.g&&!GATE.c,ls=sit?(inp.l?1:0)-(inp.r?1:0):0;
 bk+=((ib?1:0)-bk)*Math.min(1,dt*(ib?2.2:6));
 let acc=0,bd=0;
 if(sit){if(ig)acc+=16*(1-vf/(VC*1.03));if(nOn)acc+=36*NB*Math.max(0,1-vf/(VN*NB*1.04));if(!ig&&vf>0)acc-=.0006*vf*vf+.25;bd=15*bk*(1-.35*sl)}else bd=20;
 if(acc<0&&vf<=0)acc=0;
 steer+=(ls-steer)*Math.min(1,dt*5);
 lean+=(steer*LMAX*(.35+.65*cl(Math.abs(vf)/25,0,1))-lean)*Math.min(1,dt*3.2);
 let om=GR*Math.tan(lean*(1-.4*sl))/Math.max(Math.abs(vf),4);om=cl(om*cl(Math.abs(vf)/2,0,1)*(vf<0?-1:1),-1.8,1.8);
 const aT=acc>0?acc*.5:0,D=Math.hypot(vf*om,(vf>.5?bd:0)+aT),G=off?5:GRIP;
 let tg2=D>G?cl((D-G)/(G*.4),0,1):0;
 if(bk>.8&&vf>22)tg2=Math.max(tg2,(bk-.8)*3*cl(vf/70,.4,1));
 sl+=(tg2-sl)*Math.min(1,dt*(tg2>sl?10:2.2));
 const omE=om*(1+sl)+sl*(Math.sin(t*7)*1.3*(bk>.5?1:.3)+ls*.8);
 const kg=(off?3:11)*(1-sl)+1.1*sl,vl0=vl;vl*=Math.exp(-kg*dt);
 if(vf>0)vf=Math.max(0,vf-Math.abs(vl0-vl)*(.03+.35*sl));
 vf+=acc*dt;
 if(vf>.5)vf=Math.max(0,vf-bd*dt);else if(sit&&ib)vf=Math.max(-6,vf-4*dt);else if(vf<0)vf=Math.min(0,vf+3*dt);
 if(!sit&&Math.abs(vf)<.5)vf=0;
 if(off&&vf>20)vf-=(vf-20)*Math.min(1,1.2*dt);else if(!nOn&&vf>VC)vf-=(vf-VC)*Math.min(1,.7*dt);
 if(vf>VN*NB)vf-=(vf-VN*NB)*Math.min(1,dt*1.5);
 Vx=fx*vf+rx*vl;Vz=fz*vf+rz*vl;h+=omE*dt;
 rig.position.x+=Vx*KW*dt;rig.position.z+=Vz*KW*dt;
 {const bi=ni(rig.position.x,rig.position.z);if(bi>=0){const l=TK.lat(rig.position.x,rig.position.z,bi),L=TK.FO-.7;if(Math.abs(l)>L){const s=l>0?1:-1,ex=l-s*L,nx=TK.NX[bi]*s,nz=TK.NZ[bi]*s;rig.position.x-=TK.NX[bi]*ex;rig.position.z-=TK.NZ[bi]*ex;
  const vn=Vx*nx+Vz*nz;if(vn>0){vf-=(nx*fx+nz*fz)*vn;vl-=(nx*rx+nz*rz)*vn;if(vn>4){vf*=1-Math.min(.35,vn/70);if(vn>12&&typeof puff==='function')puff(.25,260,70,.2)}Vx=fx*vf+rx*vl;Vz=fz*vf+rz*vl}}}}
 aLong=acc-(vf>.5?bd:0);v=Math.hypot(Vx,Vz)*(vf<-.1?-1:1)}
// ---- звук электробайка ----
let AC=null,AD=null,mute=LS.g('ht_mute','0')=='1',vol=parseFloat(LS.g('ht_vol','1'));if(!(vol>=0&&vol<=1))vol=1;
const mastG=()=>mute?0:.7*vol;
function audioInit(){if(AC)return;try{
 AC=new(window.AudioContext||window.webkitAudioContext)();
 const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const G=x=>{const n=AC.createGain();n.gain.value=x;return n},O=(ty,f)=>{const o=AC.createOscillator();o.type=ty;o.frequency.value=f;o.start();return o},
  NS=()=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;s.start();return s},
  BP=(f,q)=>{const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;return b},LP=f=>{const b=AC.createBiquadFilter();b.type='lowpass';b.frequency.value=f;return b};
 const comp=AC.createDynamicsCompressor(),master=G(mastG());master.connect(comp);comp.connect(AC.destination);AD={master,nb,pN:0,pL:false};
 // мотор: резонансный «вой» (бывший звук нитро)
 AD.on=O('sawtooth',300);AD.o2=O('sawtooth',450);AD.bn=BP(800,5);AD.gM=G(0);const m2=G(.45);
 AD.on.connect(AD.bn);AD.o2.connect(m2);m2.connect(AD.bn);AD.bn.connect(AD.gM);AD.gM.connect(master);
 AD.o3=O('sine',45);AD.gB=G(0);AD.o3.connect(AD.gB);AD.gB.connect(master);
 AD.bw=BP(600,.7);AD.gW=G(0);NS().connect(AD.bw);AD.bw.connect(AD.gW);AD.gW.connect(master);
 AD.bs=BP(2400,4);AD.gS=G(0);NS().connect(AD.bs);AD.bs.connect(AD.gS);AD.gS.connect(master);
}catch(e){AC=null;AD=null}}
['pointerdown','touchstart','keydown','click'].forEach(n=>addEventListener(n,()=>{audioInit();if(AC&&AC.state!='running'&&!document.hidden)AC.resume()},{passive:true}));
document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden)AC.suspend();else AC.resume()});
const sndTxt=()=>{$('snd').textContent=mute?'🔇 Звук: вимк':'🔊 Звук: увімк'},setMast=()=>{if(AD)AD.master.gain.setTargetAtTime(mastG(),AC.currentTime,.05)};
$('snd').onclick=()=>{audioInit();mute=!mute;LS.s('ht_mute',mute?1:0);setMast();sndTxt()};
$('vol').value=Math.round(vol*100);$('vol').oninput=e=>{audioInit();vol=e.target.value/100;LS.s('ht_vol',vol);setMast()};sndTxt();
function sfx(up){if(!AC||!AD)return;const T=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.setValueAtTime(up?180:900,T);o.frequency.exponentialRampToValueAtTime(up?1100:160,T+.45);
 g.gain.setValueAtTime(.0001,T);g.gain.exponentialRampToValueAtTime(.18,T+.05);g.gain.exponentialRampToValueAtTime(.0001,T+.5);o.connect(g);g.connect(AD.master);o.start(T);o.stop(T+.55)}
function puff(dur,f0,f1,vl,q){if(!AC||!AD)return;const T=AC.currentTime,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=AD.nb;b.type='bandpass';b.Q.value=q||.8;
 b.frequency.setValueAtTime(f0,T);b.frequency.exponentialRampToValueAtTime(f1,T+dur);g.gain.setValueAtTime(.0001,T);g.gain.exponentialRampToValueAtTime(vl,T+.03);g.gain.exponentialRampToValueAtTime(.0001,T+dur);
 s.connect(b);b.connect(g);g.connect(AD.master);s.start(T);s.stop(T+dur+.05)}
function boom(){if(!AC||!AD)return;const T=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(140,T);o.frequency.exponentialRampToValueAtTime(38,T+.45);
 g.gain.setValueAtTime(.0001,T);g.gain.exponentialRampToValueAtTime(.6,T+.02);g.gain.exponentialRampToValueAtTime(.0001,T+.6);o.connect(g);g.connect(AD.master);o.start(T);o.stop(T+.65)}
function swp(f0,f1,dur,vl,ty){if(!AC||!AD)return;const T=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type=ty||'sine';o.frequency.setValueAtTime(f0,T);o.frequency.exponentialRampToValueAtTime(f1,T+dur);
 g.gain.setValueAtTime(.0001,T);g.gain.exponentialRampToValueAtTime(vl,T+.04);g.gain.exponentialRampToValueAtTime(.0001,T+dur);o.connect(g);g.connect(AD.master);o.start(T);o.stop(T+dur+.05)}
function zap(){swp(180,3200,.45,.22,'sawtooth');swp(90,2400,.5,.2,'sine');swp(60,35,.5,.5,'sine');blip([1800,2600,3400],.045,.05,'square',.05)}
function blip(fr,gap,dur,ty,vl){if(!AC||!AD)return;const T0=AC.currentTime;fr.forEach((f,i)=>{const T=T0+i*gap,o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.value=f;
 g.gain.setValueAtTime(.0001,T);g.gain.exponentialRampToValueAtTime(vl,T+.01);g.gain.exponentialRampToValueAtTime(.0001,T+dur);o.connect(g);g.connect(AD.master);o.start(T);o.stop(T+dur+.02)})}
function audioUpdate(){if(!AC||!AD)return;const T=AC.currentTime,s=sit?Math.abs(v):0,k=.06,sf=cl(s/VN,0,1),thr=sit&&(inp.g||nOn)?1:0,on=sit?1:0;
if(nLock&&!AD.pL)blip([150,125,100],.09,.07,'sawtooth',.14);
 if(!nLock&&AD.pL)blip([880,1320],.09,.12,'sine',.12);
 AD.pN=nOn;AD.pL=nLock;
 // нитро: тот же «вой» мотора, тон плавно растёт до 3000 Гц за 4 с
 const dT=Math.min(.1,Math.max(0,T-(AD.lt||T)));AD.lt=T;
 AD.nr=nOn&&on?Math.min(1,(AD.nr||0)+dT/4):Math.max(0,(AD.nr||0)-dT/.7);
 const nr=AD.nr,f0=240+s*9+thr*35,f=f0*Math.pow(3000/f0,nr),b0=500+s*14+thr*350;
 AD.on.frequency.setTargetAtTime(f,T,k);AD.o2.frequency.setTargetAtTime(f*(1.503-.836*nr),T,k);AD.bn.frequency.setTargetAtTime(b0+(f-b0)*nr,T,k);
 AD.gM.gain.setTargetAtTime(on*(.05+.06*cl(s/40,0,1)+.11*thr*(.5+.5*sf)),T,.08);
 AD.o3.frequency.setTargetAtTime(40+s*2.4,T,k);AD.gB.gain.setTargetAtTime(on*(.08+.1*thr),T,.1);
 AD.bw.frequency.setTargetAtTime(350+s*13,T,.1);AD.gW.gain.setTargetAtTime(on*Math.min(.45,.02+.5*sf*sf+.1*nk),T,.1);
 AD.gS.gain.setTargetAtTime(on*(s>8?cl((sl-.12)*1.4,0,.3):0),T,.05);AD.bs.frequency.setTargetAtTime(2000+sl*900,T,.1);
}

function drawFx(){const w=FX.width,hh=FX.height,sf=sit?cl((Math.abs(v)/VN-.28)/.72,0,1)*blend:0,vg=nk*blend;
 if(sf<.01&&vg<.02){if(fxOn){fc.clearRect(0,0,w,hh);fxOn=false}return}
 fxOn=true;fc.clearRect(0,0,w,hh);const cx=w/2,cy=hh*.47,Rm=Math.hypot(cx,cy);
 if(vg>.02){const g=fc.createRadialGradient(cx,cy,Rm*.45,cx,cy,Rm);g.addColorStop(0,'rgba(60,140,255,0)');g.addColorStop(1,'rgba(60,150,255,'+(.4*vg)+')');fc.fillStyle=g;fc.fillRect(0,0,w,hh)}
 fc.lineCap='round';
 for(const s of SL){const u=(t*(.9+sf*1.6+nk*1.2)*s.w+s.s)%1,r0=Rm*(.22+u*.85),ln=Rm*(.04+.22*sf+.12*nk)*u,ca=Math.cos(s.a),sa=Math.sin(s.a),al=Math.min(.7,(.08+.5*u)*(.2+.8*sf+.3*nk));
  fc.strokeStyle=(nk>.3?'rgba(170,220,255,':'rgba(255,255,255,')+al+')';fc.lineWidth=1+u*1.8;fc.beginPath();fc.moveTo(cx+ca*r0,cy+sa*r0);fc.lineTo(cx+ca*(r0+ln),cy+sa*(r0+ln));fc.stroke()}}
$('rs').onclick=()=>{let j=ni(rig.position.x,rig.position.z);if(j<0){let m=1e18;P.forEach((p,k)=>{const d=(p.x-rig.position.x)**2+(p.z-rig.position.z)**2;if(d<m){m=d;j=k}})}
 const p=P[j],q=P[(j+GRID.d+N)%N];rig.position.set(p.x,0,p.z);h=Math.atan2(-(q.x-p.x),-(q.z-p.z));v=0;Vx=Vz=0;steer=lean=sl=bk=0;
 if(!sit){px=p.x+Math.sin(h)*4.5;pz=p.z+Math.cos(h)*4.5;ph=h}
 lapT0=-1;half=false;pci=-1;$('menu').style.display='none';bat=1;bpi=null;flash('Повернувся на трасу, коло скинуто')};
$('rl').onclick=()=>{lapBest=0;LS.s('ht_best',0);flash('Рекорд скинуто')};
let sdt=1/60,lastR=0;
(function loop(){requestAnimationFrame(loop);if(innerWidth!==rsW||innerHeight!==rsH)rs();
 /* на екранах 120–144 Гц не малюємо зайві кадри: менше нагрів і рівніший хід */
 const now=performance.now();if(now-lastR<10)return;lastR=now;window.__fr=(window.__fr||0)+1;/* згладжений крок часу: без ривків після затримки кадру */
 sdt+=(Math.min(clk.getDelta(),.066)-sdt)*.25;const dt=sdt;t+=dt;
 const off=nd(rig.position.x,rig.position.z)>W+3;
 if(nLock&&nit>.25)nLock=false;
 nOn=sit&&inp.n&&!GATE.c&&!nLock&&nit>.01&&v>-1?1:0;
 if(nOn&&!nvPrev&&navigator.vibrate){try{navigator.vibrate(30)}catch(e){}}nvPrev=nOn;
 // батарея: 100% ровно на 2 круга пути по трассе
 if(bpi!==null&&sit){let d=Math.abs(ci-bpi);d=Math.min(d,N-d);if(d<N*.05){const was=bat;bat=Math.max(0,bat-d/(2*N));if(was>0&&bat===0)flash('Батарея сіла. Стій 10 секунд — зарядиться')}}bpi=ci;
 if(bat<=0){inp.g=0;inp.n=0;nOn=0;if(Math.abs(v)<1)inp.b=0}
 if(Math.abs(v)<1&&(bat<=0||bat<1&&charging)){charging=true;bat=Math.min(1,bat+dt/10);if(bat>=1)charging=false}else charging=false;
 if(nOn){nit=Math.max(0,nit-dt/8);if(nit<=0)nLock=true}else nit=Math.min(1,nit+dt*.06);
 if(sit&&lapT0<0&&v>3)lapT0=t;
 if(fr%2==0){const i2=ni(rig.position.x,rig.position.z);if(i2>=0){ci=i2;
  if(GRID.ri(pci)>=0){if(GRID.ri(ci)>N*.4&&GRID.ri(ci)<N*.6)half=true;
   if(GRID.ri(pci)>N*.9&&GRID.ri(ci)<N*.1&&sit){if(lapT0>=0&&half){const lt=t-lapT0;lapN++;const nb=!lapBest||lt<lapBest;if(nb){lapBest=lt;LS.s('ht_best',lt)}flash('КОЛО '+lapN+': '+ft(lt)+(nb?' — РЕКОРД!':''))}lapT0=t;half=false}
   else if(GRID.ri(pci)<N*.1&&GRID.ri(ci)>N*.9)half=false}
  pci=ci}}
 if(window.FINISHED){inp.g=inp.b=inp.n=0;nOn=0;const k=Math.exp(-1.6*dt);Vx*=k;Vz*=k}
 if(CR.on){inp.g=inp.b=inp.l=inp.r=inp.n=0;nOn=0;const k=Math.exp(-2.6*dt);Vx*=k;Vz*=k}
 const ns=Math.max(1,Math.ceil(dt/.0111));for(let i=0;i<ns;i++)phys(dt/ns,off);
 pt+=(cl(aLong*.004,-.08,.05)-pt)*Math.min(1,dt*5);
 {const x0=rig.position.x,z0=rig.position.z,bi=ni(x0,z0);BR=bi>=0?Math.atan(TK.bk[bi]):0;BY+=((bi>=0?TK.yAt(x0,z0,bi):0)-BY)*Math.min(1,dt*14)}
 rig.position.y=BY+Math.abs(Math.sin(CR.roll))*.22;rig.rotation.set(pt,h+CR.spin,lean*(1-.3*sl)*.9+CR.roll+BR);
 if(mixer){const m=cl(Math.abs(v)/3,0,1);if(idleA)idleA.setEffectiveWeight(1-m);
  if(moveA){moveA.setEffectiveWeight(idleA?m:1);moveA.timeScale=Math.min(4,idleA?.5+Math.abs(v)/15:Math.abs(v)/10)}mixer.update(dt)}
 if(!sit){
  const fx=cl(jy+((kd.KeyW||kd.ArrowUp)?1:0)-((kd.KeyS||kd.ArrowDown)?1:0),-1,1),sx=cl(jx+(kd.KeyD?1:0)-(kd.KeyA?1:0),-1,1),mg=Math.hypot(fx,sx),nm=mg>1?1/mg:1;
  const run=(kd.ShiftLeft||kd.ShiftRight||Math.hypot(jx,jy)>.93)?1.5:1,sp=(Math.hypot(px-rig.position.x,pz-rig.position.z)>20?14:6.5)*run*nm;
  ph+=((kd.ArrowLeft?1:0)-(kd.ArrowRight?1:0))*1.8*dt;
  px+=(-Math.sin(ph)*fx+Math.cos(ph)*sx)*sp*dt;pz+=(-Math.cos(ph)*fx-Math.sin(ph)*sx)*sp*dt;
  if(window.District){const w={x:px,y:District.ground(px,pz)+1.7,z:pz};District.hit(w,.8);px=w.x;pz=w.z}
  const dx=px-rig.position.x,dz=pz-rig.position.z,dd=Math.hypot(dx,dz);if(dd<1.15&&dd>.001){px=rig.position.x+dx/dd*1.15;pz=rig.position.z+dz/dd*1.15}
  const s='';if(s!==hs){hs=s;$('hint').textContent=s}}
 else if(hs!==''&&(hs[0]!='З'||Math.abs(v)<=2)){hs='';$('hint').textContent=''}
 blend+=((sit?1:0)-blend)*Math.min(1,dt*3);const e=blend*blend*(3-2*blend);
 if(lk||md)lkT=t;else if(sit&&t-lkT>(T3()?1:6)){ly=Math.atan2(Math.sin(ly),Math.cos(ly));const k=Math.max(0,1-2.5*dt);ly*=k;lp*=k}
 rig.updateMatrixWorld(true);
 try{podUpdate(dt);WU.forEach(f=>f(t,dt))}catch(e){if(!window._we){window._we=1;console.warn(e)}}
 lowK+=((tp==3?1:0)-lowK)*Math.min(1,dt*6);const eyeH=+$('eh').value/100;
 const eyeW=rig.localToWorld(new THREE.Vector3(seat.x,seat.y-eyeH*lowK+TUNE.ch/100,seat.z-TUNE.cz/100)),tpW=new THREE.Vector3(px,1.7+(window.District?District.ground(px,pz):0),pz);
 C.position.lerpVectors(tpW,eyeW,e);
 lc.quaternion.setFromEuler(new THREE.Euler(wp,ph,0,'YXZ'));
 qb.setFromEuler(qA.set(pt*.6,h,lean*.55+CR.roll*.45+BR*.6,'YXZ')).multiply(qh.setFromEuler(new THREE.Euler(-.32+.18*lowK+lp,ly,0,'YXZ')));
 C.quaternion.slerpQuaternions(lc.quaternion,qb,e);
 tpk+=((T3()?1:0)-tpk)*Math.min(1,dt*5);
 if(tpk>.001){const w=tpk*e,a=h+ly,cp=V(rig.position.x+Math.sin(a)*cd,Math.max(rig.position.y+.45,rig.position.y+1.25+cd*.22-lp*cd*.8+TUNE.h3/100),rig.position.z+Math.cos(a)*cd);cd+=(4.2+TUNE.d3/100-cd)*Math.min(1,dt*5);
  /* камера повторює нахил полотна: висота й відстань як на старті */
  let dy=0;const ri=ni(rig.position.x,rig.position.z),qi=ni(cp.x,cp.z);if(ri>=0&&qi>=0)dy=TK.yAt(cp.x,cp.z,qi)-TK.yAt(rig.position.x,rig.position.z,ri);cp.y+=dy;
  C.position.lerp(cp,w);C.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan2(cp.y-dy-rig.position.y-.9,cd)*.85,a,0,'YXZ')),w)}
 const sp2=cl(Math.abs(v)/VN,0,1);nk+=((nOn?1:0)-nk)*Math.min(1,dt*(nOn?5:2.5));
 const fb=Math.max(80,2*Math.atan(.66/C.aspect)*180/PI),ex=(Math.pow(sp2,1.3)*26+nk*14)*(fb>100?.6:1);
 /* горизонтальний екран: від 3-ї особи вужчий кут, щоб байк не віддалявся й не розтягувало краї */
 const b3=C.aspect>1.2?Math.max(50,2*Math.atan(.7*Math.sqrt(1.2/C.aspect))*180/PI):70;
 C.fov=Math.min(140,TUNE.cf*(1-tpk)+70+(b3-70)*tpk*e+e*((fb-70)*(1-tpk*.85)+ex*(1-tpk)));C.fov=2*Math.atan(Math.tan(C.fov*PI/360)/TUNE.zm)*180/PI;C.updateProjectionMatrix();
 if(sit){const sf=sp2*e;C.position.y+=Math.sin(t*23)*.004*nk*e;C.position.x+=Math.sin(t*19)*.012*sl*e}
 arms.visible=false;bar.visible=false;if(bar.visible)placeBar();
 C.near=tpk>.5?.25:.05;
 if(!sit)window.REAR=false;
 if(window.REAR){C.position.copy(rig.localToWorld(V(0,seat.y+.45,1.35)));C.quaternion.setFromEuler(new THREE.Euler(-.13,h+PI,0,'YXZ'));C.near=.25;C.fov=Math.max(70,fb)}
 C.updateProjectionMatrix();
 const hudOn=sit&&T3()&&!GATE.c&&!window.REAR,   /* пока идёт отсчёт, спидометр не закрывает огни */
  fpOn=sit&&!T3()&&e>.5&&!window.REAR,bc=document.body.classList;bc.toggle('hudon',hudOn);
 if(bc.contains('hudfp')!==fpOn){bc.toggle('hudfp',fpOn);if(!fpOn){hud.style.width='';hud.style.top=''}}if(fpOn)placeFP();
 wheelFx(dt);
 const nv=Math.round(nit*100);if(nv!==nvL){nvL=nv;bnb.style.setProperty('--n',nv)}
 if(fr++%6==0){if((hudOn||fpOn)&&!window.DRONE)drawHolo(Math.abs(v)*3.6,t,nit,nOn)}
 {const i=ni(C.position.x,C.position.z);if(tpk<.5&&e<.5&&i>=0&&Math.abs(TK.lat(C.position.x,C.position.z,i))<TK.FO+9){let m=-1e9;for(const d of[-6,0,6])m=Math.max(m,TK.yAt(C.position.x,C.position.z,(i+d+N)%N)+2.2);if(C.position.y<m){C.position.y=m;C.updateMatrixWorld()}}}sky.position.copy(C.position);sky.userData.update(t);try{audioUpdate()}catch(e){}if(!window.DRONE){if(/[?&]setup/.test(location.search)){/* лише невелика ділянка траси */if(C.far!==60){C.far=60;C.updateProjectionMatrix();S.fog.near=25;S.fog.far=60}sky.visible=false}R.clear();R.render(S,window.DCAM||C);drawFx();window.AFTER&&AFTER()}})();

// ---- логи для подгонки ----
$('lg').onclick=()=>{const r=x=>+x.toFixed(3),names=[],prof={};let txt;
 try{const sp=rig.position.clone(),sr=rig.rotation.clone();rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.updateMatrixWorld(true);
  const q=new THREE.Vector3();
  const scan=o=>o.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;names.push((m.name||'?')+':'+p.count+(m.isSkinnedMesh?':skin':''));
   const st=Math.max(1,Math.floor(p.count/6000));for(let i=0;i<p.count;i+=st){q.fromBufferAttribute(p,i);if(m.isSkinnedMesh)m.boneTransform(i,q);q.applyMatrix4(m.matrixWorld);
    const k=Math.round(q.z*20)/20,e=prof[k]||(prof[k]=[9,-9,0]);e[0]=Math.min(e[0],r(q.y));e[1]=Math.max(e[1],r(q.y));e[2]=Math.max(e[2],r(Math.abs(q.x)))}});
  scan(hold);parts.forEach(o=>scan(o.pv));
  rig.position.copy(sp);rig.rotation.copy(sr);rig.updateMatrixWorld(true);
  txt=JSON.stringify({wheel:{r:r(WH.r),z:r(WH.z),w:r(WH.w)},sliders:{size:$('tr').value,shift:$('tz').value},seat:seat.toArray().map(r),flip,cam:tp,yaw:r(yaw),pit:r(pit),glb:!!(model&&model.userData.glb),realWheels:parts.length,screen:[innerWidth,innerHeight],meshes:names.slice(0,30),profile_z_minY_maxY_halfX:prof})
 }catch(e){txt='Помилка логу: '+e.message}
 const a=$('lgt');a.value=txt;a.style.display='block';a.select();
 let ok=false;try{ok=document.execCommand('copy')}catch(e){}
 $('info').textContent=ok?'Логи скопійовано — вставте їх у чат':'Виділіть текст нижче й скопіюйте'};
