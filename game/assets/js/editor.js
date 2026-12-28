/* Редактор города (editor.html): ставит свои дома/модели и картинки рядом с трассой.
   Результат сохраняется сам (localStorage) и подхватывается игрой, если в меню «Город: мой». */
(function(){
const $=id=>document.getElementById(id),PI=Math.PI,T=THREE;
const R=new T.WebGLRenderer({antialias:false});R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.setClearColor(0x04030f);document.body.prepend(R.domElement);
const S=new T.Scene();S.fog=new T.Fog(0x04030f,400,5000);
const C=new T.PerspectiveCamera(60,1,.5,9000);
S.add(new T.HemisphereLight(0xaab6ff,0x2a2a5a,.9));const sun=new T.DirectionalLight(0xffffff,1);sun.position.set(300,700,200);S.add(sun);
Track.ground(T,S);const sky=SpaceSky.create(T,R);S.add(sky);
const TK=Track.build(T,S);Mods.gantry(TK,S);
function size(){R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()}addEventListener('resize',size);size();
/* ---- камера-орбита ---- */
const cam={x:TK.P[0].x,z:TK.P[0].z,y:0,d:320,yaw:0,pit:.65};
function placeCam(){const cp=Math.cos(cam.pit),dx=Math.sin(cam.yaw)*cp*cam.d,dz=Math.cos(cam.yaw)*cp*cam.d,dy=Math.sin(cam.pit)*cam.d;C.position.set(cam.x+dx,cam.y+dy,cam.z+dz);C.lookAt(cam.x,cam.y,cam.z)}
const ptr=new Map();let tap=null,lastD=0,lastMid=null;
R.domElement.addEventListener('lostpointercapture',e=>ptr.delete(e.pointerId));
R.domElement.addEventListener('pointerdown',e=>{if(e.isPrimary){ptr.clear();lastD=0;lastMid=null}R.domElement.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button});tap=ptr.size===1?{x:e.clientX,y:e.clientY,t:performance.now()}:null;lastD=0;lastMid=null});
R.domElement.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)tap=null;
 if(ptr.size===1){if(p.b===2||e.shiftKey)pan(dx,dy);else if(!tap){cam.yaw-=dx*.006;cam.pit=Math.max(.05,Math.min(1.5,cam.pit+dy*.006))}}
 else if(ptr.size===2){const a=[...ptr.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mx=(a[0].x+a[1].x)/2,my=(a[0].y+a[1].y)/2;
  if(lastD)cam.d=Math.max(15,Math.min(3500,cam.d*lastD/d));if(lastMid)pan(mx-lastMid[0],my-lastMid[1]);lastD=d;lastMid=[mx,my]}});
function pan(dx,dy){const k=cam.d*.0016,sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw);cam.x-=(cy*dx+sy*dy)*k;cam.z-=(-sy*dx+cy*dy)*k}
const up=e=>{const was=ptr.size===1&&tap&&performance.now()-tap.t<400;ptr.delete(e.pointerId);if(was){onTap(e.clientX,e.clientY)}tap=null;lastD=0;lastMid=null};
R.domElement.addEventListener('pointerup',up);R.domElement.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);tap=null});
R.domElement.addEventListener('wheel',e=>{e.preventDefault();cam.d=Math.max(15,Math.min(3500,cam.d*(e.deltaY>0?1.12:.89)))},{passive:false});
R.domElement.addEventListener('contextmenu',e=>e.preventDefault());
/* ---- объекты ---- */
const objs=[];let sel=null,nid=1;const bh=new T.BoxHelper(new T.Object3D(),0xffee00);bh.visible=false;bh.frustumCulled=false;S.add(bh);
const rc=new T.Raycaster(),m2=new T.Vector2();
function ray(x,y){m2.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);rc.setFromCamera(m2,C)}
function groundAt(x,y){ray(x,y);const o=rc.ray.origin,d=rc.ray.direction;if(Math.abs(d.y)<1e-4)return null;const t=-o.y/d.y;return t>0?new T.Vector3(o.x+d.x*t,0,o.z+d.z*t):null}
function onTap(x,y){ray(x,y);const hit=rc.intersectObjects(objs.map(e=>e.obj),true)[0];
 if(hit){let o=hit.object;while(o&&!(o.userData&&o.userData.eid))o=o.parent;const e=o&&objs.find(q=>q.id===o.userData.eid);if(e){select(e);return}}
 if(sel&&$('tapmove').checked){const g=groundAt(x,y);if(g){sel.d.x=g.x;sel.d.z=g.z;apply(sel);dirty()}}else select(null)}
async function build(d){let obj;
 if(d.t==='g'){obj=new T.Group();GS.forEach(([x,b],i)=>{const m=new T.Mesh(new T.BoxGeometry(1.4,2,3),new T.MeshBasicMaterial({color:i?0x35e6ff:0x7fff00}));m.position.set(-x,1,-b);obj.add(m)});obj.add(new T.ArrowHelper(new T.Vector3(0,0,1),new T.Vector3(0,3,2),14,0xffee00,5,4));return obj}
 if(d.t==='m'){const m=await City.loadModel(T,d.n);obj=new T.Group();obj.add(m.root.clone(true));obj.userData.h0=m.height}
 else if(d.t==='i'){obj=await City.makeImage(T,d)}else{obj=await City.makeSpecial(T,d,{TK,S,preview:true});if(!obj)throw new Error('нет mods.js')}
 return obj}
function apply(e){place0(e);City.tilt(e.obj,e.d)}
function place0(e){const d=e.d,o=e.obj;o.userData.eid=e.id;
 if(d.t==='g'){City.snap(TK,d);o.position.set(d.x,0,d.z);o.rotation.y=d.ry;return}
 if(d.t==='p'){o.position.set(d.x,d.y||0,d.z);o.rotation.y=d.ry||0;if(e===sel)bh.setFromObject(o);return}
 if(d.t==='f'||d.t==='b'){Mods.place(o,d);if(e===sel)bh.setFromObject(o);return}
 if(d.t==='s'){o.position.x=d.x;o.position.z=d.z;if(e===sel)bh.setFromObject(o);return}
 if(d.t==='m'){const k=(d.hgt||20)/o.userData.h0;o.scale.setScalar(k);o.position.set(d.x,d.y||0,d.z);o.rotation.set(0,d.ry||0,0)}
 else if(d.mode==='g'){o.rotation.set(-PI/2,0,0);o.rotateZ(d.ry||0);o.position.set(d.x,(d.y||0)+.12,d.z)}
 else{o.rotation.set(0,d.ry||0,0);o.position.set(d.x,(d.y||0)+(d.h||o.userData.h)/2,d.z)}
 if(e===sel){bh.setFromObject(o);}}
async function add(d){const e={id:nid++,d};try{e.obj=await build(d)}catch(err){say('Не загрузилось: '+d.n+' ('+(err.message||err)+')');return null}
 if(d.t==='i'){d.w=e.obj.userData.w;d.h=e.obj.userData.h}S.add(e.obj);objs.push(e);apply(e);return e}
async function rebuildImg(e){const old=e.obj;S.remove(old);e.obj=await build(e.d);S.add(e.obj);apply(e)}
function select(e){sel=e;bh.visible=!!e;if(e)bh.setFromObject(e.obj);fill();document.body.classList.toggle('hassel',!!e)}
function dirty(){clearTimeout(dirty.t);$('saved').textContent='…';dirty.t=setTimeout(save,600)}
function save(){City.saveLayout({objs:objs.map(e=>e.d)});$('saved').textContent='сохранено ✓'}
function say(m){const t=$('toast');t.textContent=m;t.style.opacity=1;clearTimeout(say.t);say.t=setTimeout(()=>t.style.opacity=0,3500)}
async function load(L){for(const e of objs.splice(0))S.remove(e.obj);select(null);for(const d of (L.objs||[]))await add(d)}
/* ---- панель ---- */
const num=(id,fn)=>{$(id).oninput=()=>{if(!sel)return;fn(+$(id).value);const s=$(id+'v');if(s)s.textContent=$(id).value;apply(sel);dirty()}};
const TN={g:'Решётка игроков',p:'Дорожка / платформа',m:'Модель: ',i:'Картинка: ',f:'Фонтан',b:'Баннер (анимация)',s:'Старт: огни + девушка'};
const spDirty=e=>{clearTimeout(spDirty.t);spDirty.t=setTimeout(()=>rebuildImg(e),350)};
function fill(){const e=sel;$('selinfo').textContent=e?TN[e.d.t]+(e.d.n||''):'Ничего не выбрано — тапни объект или поставь из библиотеки';
 if(!e)return;const d=e.d,t=d.t,im=t==='i';
 const cfg={m:[3,250,d.hgt,'Высота, м'],i:[5,300,d.w,'Ширина, м'],f:[6,80,d.w||14,'Ширина, м'],b:[10,200,d.w||40,'Ширина, м'],s:[1,20,d.sc||5,'Размер девушки, ×'],p:[1,300,d.w||10,'Ширина, м']}[t];
 $('sz').min=cfg[0];$('sz').max=cfg[1];$('sz').value=cfg[2];$('szv').textContent=$('sz').value;$('szl').textContent=cfg[3];
 $('ry').value=Math.round(((d.ry||0)*180/PI%360+360)%360);$('ryv').textContent=$('ry').value;$('yy').value=d.y||0;$('yyv').textContent=$('yy').value;
 $('imopts').style.display=im?'':'none';if(im){$('col').value=d.col||'#35e6ff';$('mv').classList.toggle('on',d.mode!=='g');$('mg').classList.toggle('on',d.mode==='g')}
 $('stopts').style.display=t==='s'?'':'none';if(t==='s'){$('wa').value=Math.round(((d.wa||0)*180/PI%360+360)%360);$('wav').textContent=$('wa').value;$('wd').value=d.wd||40;$('wdv').textContent=$('wd').value}
 $('bnopts').style.display=t==='b'?'':'none';if(t==='b')$('girl').value=d.g||''
 $('popts').style.display=t==='p'?'':'none';if(t==='p'){$('pk').value=d.k||'r';$('pl').value=d.h||10;$('plv').textContent=$('pl').value;$('pth').value=d.th||.4;$('pthv').textContent=$('pth').value;$('pcol').value=d.col||'#35e6ff'}}
num('sz',v=>{const d=sel.d;if(d.t==='m')d.hgt=v;else if(d.t==='f'||d.t==='b')d.w=v;else if(d.t==='s'){d.sc=v;spDirty(sel)}else if(d.t==='p'){d.w=v;spDirty(sel)}else{const r=d.h/d.w;d.w=v;d.h=v*r;rebuildImg(sel)}});
num('ry',v=>{sel.d.ry=v*PI/180;if(sel.d.t==='s')spDirty(sel)});num('yy',v=>{sel.d.y=v;if(sel.d.t==='s')spDirty(sel)});
num('pl',v=>{sel.d.h=v;spDirty(sel)});num('pth',v=>{sel.d.th=v;spDirty(sel)});
$('pk').onchange=()=>{if(sel&&sel.d.t==='p'){sel.d.k=$('pk').value;spDirty(sel);dirty()}};$('pcol').oninput=()=>{if(sel&&sel.d.t==='p'){sel.d.col=$('pcol').value;spDirty(sel);dirty()}};
num('wa',v=>{sel.d.wa=v*PI/180;spDirty(sel)});num('wd',v=>{sel.d.wd=v;spDirty(sel)});
$('girl').onchange=()=>{if(sel&&sel.d.t==='b'){sel.d.g=$('girl').value;rebuildImg(sel);dirty()}};
$('col').oninput=()=>{if(sel){sel.d.col=$('col').value;rebuildImg(sel);dirty()}};
$('mv').onclick=()=>{if(sel&&sel.d.t==='i'){sel.d.mode='v';apply(sel);fill();dirty()}};$('mg').onclick=()=>{if(sel&&sel.d.t==='i'){sel.d.mode='g';apply(sel);fill();dirty()}};
function nudge(fx,fz){if(!sel)return;const st=+$('step').value,sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw);/* вправо по экрану = (cy,-sy), «вперёд» (от камеры) = (-sy,-cy) */
 sel.d.x+=(cy*fx+(-sy)*fz)*st;sel.d.z+=(-sy*fx+(-cy)*fz)*st;apply(sel);dirty()}
$('nl').onclick=()=>nudge(-1,0);$('nr').onclick=()=>nudge(1,0);$('nf').onclick=()=>nudge(0,1);$('nb').onclick=()=>nudge(0,-1);
$('rl').onclick=()=>{if(sel){sel.d.ry=(sel.d.ry||0)+PI/12;apply(sel);fill();dirty();if(sel.d.t==='s')spDirty(sel)}};$('rr').onclick=()=>{if(sel){sel.d.ry=(sel.d.ry||0)-PI/12;apply(sel);fill();dirty();if(sel.d.t==='s')spDirty(sel)}};
$('del').onclick=()=>{if(!sel||sel.d.t==='g')return;S.remove(sel.obj);objs.splice(objs.indexOf(sel),1);select(null);dirty()};
$('dup').onclick=async()=>{if(!sel||sel.d.t==='g')return;if(sel.d.t==='s'){say('Старт может быть только один');return}const d=JSON.parse(JSON.stringify(sel.d));d.x+=20;d.z+=20;const e=await add(d);if(e){select(e);dirty()}};
$('desel').onclick=()=>select(null);
async function place(d){if(d.t==='s'&&objs.some(e=>e.d.t==='s')){say('Старт уже есть — выбери его тапом');return}d.x=cam.x;d.z=cam.z;d.y=0;d.ry=0;const e=await add(d);if(e){select(e);dirty();tab('obj')}}
/* ---- библиотека ---- */
async function lib(){const a=await City.listAll(),box=$('lib');box.innerHTML='';
 const sp=(label,f)=>{const r=document.createElement('div');r.className='it';const b=document.createElement('button');b.textContent=label;b.onclick=()=>place(f());r.append(b);box.append(r)};
 sp('🧱 Дорожка / тротуар',()=>({t:'p',k:'r',w:8,h:60,th:.4,col:'#35e6ff'}));sp('⭕ Круглая платформа (под фонтан)',()=>({t:'p',k:'c',w:30,th:.5,col:'#ff3df2'}));
 sp('⛲ Фонтан (инстансинг)',()=>({t:'f',w:14}));sp('🎞 Голо-баннер с анимацией',()=>({t:'b',w:40,g:''}));sp('🏁 Старт: огни + девушка (один)',()=>({t:'s',sc:5,wd:40,wa:0}));
 {const gs=$('girl'),v=gs.value;gs.innerHTML='';const o0=document.createElement('option');o0.value='';o0.textContent='стандартная';gs.append(o0);a.images.forEach(n=>{const o=document.createElement('option');o.value=n;o.textContent=n;gs.append(o)});gs.value=v}
 const row=(kind,n)=>{const r=document.createElement('div');r.className='it';const b=document.createElement('button');b.textContent=(kind==='m'?'🏠 ':'🖼 ')+n;
  b.onclick=()=>place(kind==='m'?{t:'m',n,hgt:25}:{t:'i',n,w:60,h:0,col:'#35e6ff',mode:'v'});const x=document.createElement('button');x.textContent='✕';x.className='x';
  x.onclick=async()=>{await City.del(kind==='m'?'models':'images',n);lib()};r.append(b,x);box.append(r)};
 a.models.forEach(n=>row('m',n));a.images.forEach(n=>row('i',n));if(!a.models.length&&!a.images.length){const h=document.createElement('div');h.className='hint';h.textContent='Модели и картинки пока не загружены — кнопки «+ Модели» и «+ Картинки» выше.';box.append(h)}}
$('addm').onchange=async e=>{for(const f of e.target.files){await City.put('models',f.name,await f.arrayBuffer())}e.target.value='';lib();say('Модели добавлены, строю город…');District.build(T,S,TK)};
$('addi').onchange=async e=>{for(const f of e.target.files){await City.put('images',f.name,f)}e.target.value='';lib();say('Картинки добавлены')};
/* ---- сцена ---- */
$('dl2').onclick=async()=>{const a=await City.listAll(),b=document.createElement('a');b.href=URL.createObjectURL(new Blob([JSON.stringify({models:a.models,images:a.images,layout:'layout.json'},null,1)],{type:'application/json'}));b.download='list.json';b.click()};
$('dl').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:Date.now(),objs:objs.map(e=>e.d)},null,1)],{type:'application/json'}));a.download='layout.json';a.click()};
$('ul').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{await load(JSON.parse(await f.text()));dirty();say('Расстановка загружена')}catch(x){say('Не получилось прочитать файл')}e.target.value=''};
$('clr').onclick=()=>{if(confirm('Убрать все объекты?')){load({objs:[]});dirty()}};
const cityV=()=>localStorage.getItem('ht_city')==='mine';
const cb=$('citymode');cb.checked=cityV();cb.onchange=()=>localStorage.setItem('ht_city',cb.checked?'mine':'builtin');
$('gostart').onclick=()=>{cam.x=TK.P[0].x;cam.z=TK.P[0].z;cam.d=320;cam.pit=.65};
$('gotop').onclick=()=>{cam.d=Math.min(3500,Math.max(cam.d,900));cam.pit=1.45};
function tab(n){['lib','obj','scn'].forEach(k=>{$('t_'+k).style.display=k===n?'':'none';$('b_'+k).classList.toggle('on',k===n)})}
['lib','obj','scn'].forEach(k=>$('b_'+k).onclick=()=>tab(k));tab('lib');
$('tog').onclick=()=>document.body.classList.toggle('closed');
/* ---- старт ---- */
/* ---- гизмо: стрелки / кольца / кубики ---- */
const GS=[[0,0],[-5,9],[5,9],[-11,18],[0,18],[11,18]];
let gm='translate',drag=null;const G=new T.Group();G.visible=false;S.add(G);
const AX={x:new T.Vector3(1,0,0),y:new T.Vector3(0,1,0),z:new T.Vector3(0,0,1)},COL={x:0xff3b4e,y:0x6dff2a,z:0x3b8cff,c:0xffe600};
const mat=(col,o)=>new T.MeshBasicMaterial({color:col,depthTest:false,depthWrite:false,transparent:true,opacity:o===undefined?1:o,side:T.DoubleSide,fog:false});
const sets={translate:new T.Group(),rotate:new T.Group(),scale:new T.Group()};
function part(set,k,geo,pos,rot,hit){const m=new T.Mesh(geo,mat(COL[k],hit?0:1));m.userData.k=k;m.renderOrder=999;m.frustumCulled=false;if(pos)m.position.copy(pos);if(rot)m.rotation.set(...rot);sets[set].add(m)}
for(const k in AX){const v=AX[k],r=k==='x'?[0,0,-PI/2]:k==='z'?[PI/2,0,0]:[0,0,0],at=n=>v.clone().multiplyScalar(n);
 for(const s of ['translate','scale']){part(s,k,new T.CylinderGeometry(.018,.018,1,8),at(.5),r);
  part(s,k,s==='scale'?new T.BoxGeometry(.16,.16,.16):new T.ConeGeometry(.09,.26,16),at(1.08),r);part(s,k,new T.CylinderGeometry(.13,.13,1,8),at(.75),r,true)}
 const q=k==='x'?[0,PI/2,0]:k==='y'?[PI/2,0,0]:[0,0,0];part('rotate',k,new T.TorusGeometry(1,.018,8,64),null,q);part('rotate',k,new T.TorusGeometry(1,.1,6,48),null,q,true)}
part('translate','c',new T.BoxGeometry(.24,.24,.24));part('scale','c',new T.BoxGeometry(.24,.24,.24));
for(const k in sets)G.add(sets[k]);
function mode(m){gm=m;for(const k in sets)sets[k].visible=k===m;document.querySelectorAll('#gz [data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===m))}
document.querySelectorAll('#gz [data-m]').forEach(b=>b.onclick=()=>mode(b.dataset.m));mode('translate');
const V=new T.Vector3();
function scr(p){V.copy(p).project(C);return new T.Vector2((V.x+1)/2*innerWidth,(1-V.y)/2*innerHeight)}
function sync(){G.visible=!!sel;if(!sel)return;const d=sel.d;G.position.set(d.x,d.y||0,d.z);G.scale.setScalar(C.position.distanceTo(G.position)*.14);
 const flat=d.t==='s'||d.t==='g'||(d.t==='i'&&d.mode==='g');for(const m of sets.rotate.children)m.visible=!flat||m.userData.k==='y'}
const cv=R.domElement;
cv.addEventListener('pointerdown',ev=>{if(drag){ev.stopImmediatePropagation();return}if(!sel)return;sync();G.updateMatrixWorld(true);ray(ev.clientX,ev.clientY);
 const hit=rc.intersectObjects(sets[gm].children).find(h=>h.object.visible);if(!hit)return;ev.stopImmediatePropagation();cv.setPointerCapture(ev.pointerId);
 const k=hit.object.userData.k,o=G.position.clone(),L=G.scale.x,p0=scr(o),s0=new T.Vector2(ev.clientX,ev.clientY);
 drag={id:ev.pointerId,k,L,p0,s0,d:Object.assign({},sel.d),oy:sel.obj.position.y,g:groundAt(ev.clientX,ev.clientY),
  dir:k==='c'?null:scr(o.clone().addScaledVector(AX[k],L)).sub(p0),side:k==='c'?1:Math.sign(C.position.clone().sub(o).dot(AX[k]))||1}},true);
cv.addEventListener('pointermove',ev=>{if(!drag||ev.pointerId!==drag.id)return;ev.stopImmediatePropagation();
 const {k,L,p0,s0,d:a,dir,side}=drag,d=sel.d,m=new T.Vector2(ev.clientX,ev.clientY),mv=m.clone().sub(s0),t=dir?mv.dot(dir)/Math.max(400,dir.lengthSq()):0;
 if(gm==='translate'){if(k==='c'){const g=groundAt(m.x,m.y);if(g&&drag.g){d.x=a.x+g.x-drag.g.x;d.z=a.z+g.z-drag.g.z}}else if(k==='y'){d.y=(a.y||0)+t*L;if(d.t==='s')sel.obj.position.y=drag.oy+t*L}else d[k]=a[k]+t*L}
 else if(gm==='rotate'){let w=Math.atan2(m.y-p0.y,m.x-p0.x)-Math.atan2(s0.y-p0.y,s0.x-p0.x);w=-Math.atan2(Math.sin(w),Math.cos(w))*side;const f={x:'rx',y:'ry',z:'rz'}[k];d[f]=(a[f]||0)+w}
 else{const q=Math.max(.05,k==='c'?Math.exp((mv.x-mv.y)*.006):1+t);
  if(d.t==='p'){if(k==='c'||k==='x')d.w=a.w*q;if(a.h&&(k==='c'||k==='z'))d.h=a.h*q;if(k==='y')d.th=(a.th||.4)*q}
  else if(d.t==='m')d.hgt=(a.hgt||20)*q;else if(d.t==='s')d.sc=(a.sc||5)*q;else if(d.t!=='g'){d.w=(a.w||14)*q;if(a.h)d.h=a.h*q}}
 if(d.t!=='p'&&!(d.t==='i'&&gm==='scale'))apply(sel);if(d.t==='g')arch()},true);
const end=ev=>{if(!drag||ev.pointerId!==drag.id)return;ev.stopImmediatePropagation();drag=null;const t=sel.d.t;if(t==='p'||t==='s')spDirty(sel);else if(t==='i')rebuildImg(sel);else apply(sel);fill();dirty()};
for(const n of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,end,true);
function arch(){const q=objs.find(o=>o.d.t==='g'),A=Mods.gantry(TK,S);if(q&&A)City.gantryAt(TK,A,City.near(TK,q.d.x,q.d.z),q.d.rv?-1:1)}
const sheet=$('sheet'),panel=()=>{sheet.style.display=sheet.style.display==='none'?'block':'none';document.body.classList.remove('closed')};
$('tog').onclick=panel;$('x').onclick=panel;
$('dir').onclick=()=>{const e=objs.find(q=>q.d.t==='g');if(!e)return;e.d.rv=!e.d.rv;apply(e);arch();dirty();select(e);say(e.d.rv?'Едем в обратную сторону':'Едем вперёд')};
/* сброс: кнопки вверху панели, подтверждение вторым нажатием */
{const row=document.createElement('div');row.className='row';$('sheet').prepend(row);
 const b=(f)=>{const x=document.createElement('button');x.onclick=()=>f(x);row.append(x);return x};
 let armed=0;const r=b(async x=>{if(!armed){armed=setTimeout(()=>{armed=0;x.textContent=RT},3000);x.textContent='Нажми ещё раз: сбросить';return}
  clearTimeout(armed);armed=0;x.textContent=RT;select(null);const L={objs:City.defaults(TK,[])};await load(L);arch();dirty();say('Расстановка сброшена')});
 const RT='🗑 Сбросить расстановку';r.textContent=RT;
 const off=()=>localStorage.getItem('ht_district')==='off',label=x=>x.textContent=off()?'🏙 Вернуть город':'🏙 Убрать город';
 const Q=()=>localStorage.getItem('ht_q')==='low',ql=x=>x.textContent=Q()?'⚡ Качество: низкое':'✨ Качество: высокое';
 ql(b(x=>{localStorage.setItem('ht_q',Q()?'high':'low');ql(x);District.build(T,S,TK)}));
 label(b(x=>{localStorage.setItem('ht_district',off()?'on':'off');label(x);District.build(T,S,TK)}))}
let tt=0;(function loop(){requestAnimationFrame(loop);tt+=.016;placeCam();sky.position.copy(C.position);sky.userData.update(tt);Mods.tick(tt,.016,C,R);if(sel)bh.setFromObject(sel.obj);sync();R.render(S,C)})();
(async()=>{await lib();try{const L=await City.loadLayout('edit');City.defaults(TK,L.objs=L.objs||[]);await load(L);arch();District.build(T,S,TK);if(objs.length)say('Загружено объектов: '+objs.length)}catch(e){console.warn(e)}fill();$('saved').textContent='готово'})();
window.addEventListener('beforeunload',()=>{try{save()}catch(e){}});
})();
