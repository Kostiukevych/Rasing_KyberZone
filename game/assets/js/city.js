/* City: свои дома/модели и картинки в городе.
   Общий файл для игры и editor.html.
   Где лежат данные:
     • загружено через редактор → в памяти браузера (IndexedDB), расстановка — localStorage 'ht_city_layout';
     • файлы в папке game/assets/models/city/ (+ list.json и layout.json) — работают и на GitHub Pages.
   В игре модели рисуются через InstancedMesh: сотня одинаковых домов = один вызов отрисовки на деталь модели. */
window.City=(function(){
const KEY='ht_city_layout';let DIR='assets/models/city/';   /* если папки city нет — пробуем sity */
/* ---------- хранилище ---------- */
function db(){return new Promise((ok,no)=>{const r=indexedDB.open('cityAssets',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('models');d.createObjectStore('images')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function idb(store,mode,fn){return db().then(d=>new Promise((ok,no)=>{const t=d.transaction(store,mode),q=fn(t.objectStore(store));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)}))}
const put=(store,name,val)=>idb(store,'readwrite',s=>s.put(val,name));
const get=(store,name)=>idb(store,'readonly',s=>s.get(name)).catch(()=>null);
const keys=store=>idb(store,'readonly',s=>s.getAllKeys()).catch(()=>[]);
const del=(store,name)=>idb(store,'readwrite',s=>s.delete(name));
function folder(){const t=d=>xget(d+'list.json','json').then(j=>{DIR=d;return j});return t('assets/models/city/').catch(()=>t('assets/models/sity/')).catch(()=>({})).then(j=>({models:j.models||[],images:j.images||[],layout:j.layout||'layout.json'}))}
async function listAll(){const f=await folder(),m=await keys('models'),i=await keys('images');
 const u=a=>[...new Set(a)];return{models:u([...m,...f.models]),images:u([...i,...f.images])}}
/* ---------- загрузка моделей (один раз на имя) ---------- */
const MC=new Map();
function parse(T,buf,name){return new Promise((ok,no)=>{const ext=name.split('.').pop().toLowerCase();
 try{if(ext==='fbx'){ok(new T.FBXLoader().parse(buf,''))}
  else{const L=new T.GLTFLoader();if(T.DRACOLoader){const d=new T.DRACOLoader();d.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.4.1/');L.setDRACOLoader(d)}
   L.parse(buf,'',g=>ok(g.scene),no)}}catch(e){no(e)}})}
function loadModel(T,name){if(MC.has(name))return MC.get(name);
 const p=(async()=>{let buf=await get('models',name);if(!buf){buf=await xget(DIR+name,'arraybuffer')}
  const raw=await parse(T,buf,name),box=new T.Box3().setFromObject(raw),c=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3());
  raw.position.set(-c.x,-box.min.y,-c.z);const pivot=new T.Group();pivot.add(raw);pivot.updateMatrixWorld(true);
  return{root:pivot,height:Math.max(.01,sz.y),size:sz}})();
 MC.set(name,p);p.catch(()=>MC.delete(name));return p}
/* ---------- картинки ---------- */
const IC=new Map();
function loadTex(T,name){if(IC.has(name))return IC.get(name);
 const p=(async()=>{let url=null;const b=await get('images',name);if(b)url=URL.createObjectURL(b);else url=DIR+name;
  return new Promise((ok,no)=>new T.TextureLoader().load(url,t=>{t.anisotropy=4;ok(t)},undefined,no))})();
 IC.set(name,p);p.catch(()=>IC.delete(name));return p}
/* картинка в неоновой рамке: d={n,w,h,col,mode:'v'|'g'} — w,h в метрах */
async function makeImage(T,d){const g=new T.Group(),tex=await loadTex(T,d.n).catch(()=>null),w=d.w||40,h=d.h||(tex&&tex.image?w*tex.image.height/tex.image.width:w*.6);
 g.add(Object.assign(new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,side:2,color:tex?0xffffff:0x223355,depthWrite:false})),{renderOrder:3}));
 const col=new T.Color(d.col||'#35e6ff'),fm=new T.MeshBasicMaterial({color:col,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,side:2}),t=Math.max(.2,Math.min(w,h)*.03);
 [[0,h/2,w+t,t],[0,-h/2,w+t,t],[-w/2,0,t,h],[w/2,0,t,h]].forEach(([x,y,a,b])=>{const m=new T.Mesh(new T.PlaneGeometry(a,b),fm);m.position.set(x,y,.02);m.renderOrder=4;g.add(m)});
 const gl=new T.Mesh(new T.PlaneGeometry(w+t*6,h+t*6),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false,side:2}));gl.position.z=-.03;gl.renderOrder=2;g.add(gl);
 g.userData={t:'i',n:d.n,w,h};return g}
/* ---------- макет ---------- */
function toMatrix(T,o,m){const q=new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,'YXZ'));return m.compose(new T.Vector3(o.x,o.y||0,o.z),q,new T.Vector3(1,1,1))}
/* где брать расстановку: файл layout.json из папки (GitHub Pages) или то, что сохранено в этом браузере.
   • в файле стоит "final":true — игра и обзор всегда берут ФАЙЛ (окончательная расстановка для всех устройств);
   • иначе берётся более свежая по полю v (время сохранения); редактор (pref='edit') всегда открывает своё, если оно есть. */
async function loadLayout(pref){let loc=null,fil=null;
 try{const s=localStorage.getItem(KEY);if(s)loc=JSON.parse(s)}catch(e){}
 try{const f=await folder();fil=await xget(DIR+f.layout,'json')}catch(e){}
 fil=fil||window.LAYOUT||null;
 if(fil&&fil.final&&pref!=='edit')return fil;
 if(loc&&loc.objs&&(pref==='edit'||!fil||(loc.v||0)>=(fil.v||0)))return loc;
 return fil||loc||{objs:[]}}
function saveLayout(l){try{l.v=Date.now();localStorage.setItem(KEY,JSON.stringify(l))}catch(e){}}
/* ---------- в игре: инстансинг ---------- */
/* ---------- дорожки, тротуары и платформы (материал 'p'): плита с плиточной текстурой и неоновой каймой ---------- */
let PT=null;const EM=new Map();
function paveTex(T){if(PT)return PT;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#171b30';x.fillRect(0,0,128,128);
 for(let i=0;i<300;i++){x.fillStyle='rgba(255,255,255,'+Math.random()*.035+')';x.fillRect(Math.random()*128,Math.random()*128,2,2)}
 x.strokeStyle='rgba(90,140,255,.3)';x.lineWidth=2;x.strokeRect(1,1,126,126);PT=new T.CanvasTexture(c);PT.wrapS=PT.wrapT=T.RepeatWrapping;PT.anisotropy=4;return PT}
const PAVE={};
function makePlat(T,d){const circ=d.k==='c',w=Math.max(1,d.w||10),h=circ?w:Math.max(1,d.h||10),th=Math.max(.05,d.th||.4),col=d.col||'#35e6ff';
 const geo=circ?new T.CylinderGeometry(.5,.5,1,64):new T.BoxGeometry(1,1,1);geo.scale(w,th,h);geo.translate(0,th/2,0);
 const p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/4,p.getZ(i)/4);   /* плитка 4 м, не растягивается */
 const mat=PAVE.m||(PAVE.m=new T.MeshBasicMaterial({map:paveTex(T)})),g=new T.Group(),slab=new T.Mesh(geo,mat);g.add(slab);
 let em=EM.get(col);if(!em){em=new T.MeshBasicMaterial({color:new T.Color(col),transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false});EM.set(col,em)}
 const E=.35,y=th+.03;
 if(circ){const r=new T.Mesh(new T.RingGeometry(w/2-E,w/2,64).rotateX(-Math.PI/2),em);r.position.y=y;g.add(r)}
 else[[0,-h/2,w,E],[0,h/2,w,E],[-w/2,0,E,h],[w/2,0,E,h]].forEach(([x,z,sx,sz])=>{const r=new T.Mesh(new T.PlaneGeometry(sx,sz).rotateX(-Math.PI/2),em);r.position.set(x,y,z);g.add(r)});
 g.userData={t:'p'};return g}
async function makeSpecial(T,o,ctx){if(o.t==='p'){const g=makePlat(T,o);g.position.set(o.x,o.y||0,o.z);g.rotation.y=o.ry||0;return g}return window.Mods?Mods.make(T,o,ctx):null}
async function loadGame(T,S,ctx){if(/[?&]setup/.test(location.search))return; /* налаштування кнопок: без міста */
 if(localStorage.getItem('ht_city')==='off')return; /* режим без міста: ні будинків, ні пальм */
 const L=await loadLayout(),grp=new T.Group();S.add(grp);
 const byName=new Map();if(ctx&&ctx.TK)District.build(T,S,ctx.TK);(L.objs||[]).filter(o=>o.t==='m').forEach(o=>{(byName.get(o.n)||byName.set(o.n,[]).get(o.n)).push(o)});
 for(const [name,arr] of byName){let m;try{m=await loadModel(T,name)}catch(e){console.warn('city:',e);continue}
  const parts=[];m.root.updateMatrixWorld(true);m.root.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)parts.push({geo:o.geometry,mat:o.material,mw:o.matrixWorld.clone()})});
  const mp=new T.Matrix4(),sc=new T.Matrix4(),res=new T.Matrix4();
   /* рамки моделей міста — щоб дрон міг їх розпізнавати */
   {const bb=new T.Box3().setFromObject(m.root),kind=/palm|tree|lamp|пальм/i.test(name)?'Пальма':/fountain|фонтан/i.test(name)?'Фонтан':'Будинок';
    arr.forEach(o=>{const k=(o.hgt||20)/m.height,w=new T.Matrix4(),q=new T.Matrix4().makeScale(k,k,k);toMatrix(T,o,w);(window.CITYT||(window.CITYT=[])).push({n:kind,box:bb.clone().applyMatrix4(w.multiply(q))})})}
  for(const p of parts){const im=new T.InstancedMesh(p.geo,p.mat,arr.length);im.frustumCulled=false;
   arr.forEach((o,i)=>{const k=(o.hgt||20)/m.height;toMatrix(T,o,mp);sc.makeScale(k,k,k);im.setMatrixAt(i,res.multiplyMatrices(mp,sc).multiply(p.mw))});
   im.instanceMatrix.needsUpdate=true;grp.add(im)}}
 for(const o of (L.objs||[]).filter(o=>o.t==='i')){try{const g=await makeImage(T,o);g.position.set(o.x,o.y||0,o.z);g.rotation.y=o.ry||0;if(o.mode==='g'){g.rotation.set(-Math.PI/2,0,0);g.rotation.y=0;g.rotateZ(o.ry||0);g.position.y=(o.y||0)+.12}else g.position.y=(o.y||0)+(o.h||g.userData.h)/2;tilt(g,o);grp.add(g)}catch(e){console.warn('city img',e)}}
 if(ctx&&ctx.TK)L.objs=defaults(ctx.TK,L.objs||[]);
 for(const o of (L.objs||[]).filter(o=>['f','b','s','p'].includes(o.t))){try{const g=await makeSpecial(T,o,Object.assign({},ctx,{S}));if(g){Mods.place(g,o);tilt(g,o);grp.add(g)}}catch(e){console.warn('city special',e)}}
 return grp}
function near(TK,x,z){let b=0,m=1e18;TK.P.forEach((p,i)=>{const d=(p.x-x)**2+(p.z-z)**2;if(d<m){m=d;b=i}});return b}
function snap(TK,d){const i=near(TK,d.x,d.z),p=TK.P[i],q=TK.P[(i+3)%TK.N],k=d.rv?-1:1;d.x=p.x;d.z=p.z;d.ry=Math.atan2(k*(q.x-p.x),k*(q.z-p.z));return i}
/* добавляет решётку игроков и стартёра, если их ещё нет */
function defaults(TK,objs){let g=objs.find(o=>o.t==='g');if(!g){g={t:'g',x:TK.P[0].x,z:TK.P[0].z,rv:false};objs.push(g)}snap(TK,g);
 if(!objs.some(o=>o.t==='s')){const fx=Math.sin(g.ry),fz=Math.cos(g.ry);objs.push({t:'s',sc:5,wd:14,x:g.x+fx*10+fz*7,z:g.z+fz*10-fx*7,wa:Math.atan2(fz,-fx),ry:g.ry+Math.PI})}return objs}
function gantryAt(TK,A,i,d){const P=TK.P,N=TK.N;let j=i,m=0;while(m<45){const n=(j+d+N)%N;m+=Math.hypot(P[n].x-P[j].x,P[n].z-P[j].z);j=n}const q=P[(j+d*3+N)%N];A.G.position.set(P[j].x,TK.lf[j],P[j].z);A.G.rotation.y=Math.atan2(q.x-P[j].x,q.z-P[j].z);A.G.rotation.z=-Math.atan(TK.bk[j])*d}
function tilt(o,d){if((d.rx||d.rz)&&d.t!=='g'&&d.t!=='s'&&!(d.t==='i'&&d.mode==='g')){o.rotation.order='YXZ';o.rotation.x=d.rx||0;o.rotation.z=d.rz||0}}
return{tilt,gantryAt,snap,near,defaults,makeSpecial,listAll,folder,put,get,del,keys,loadModel,loadTex,makeImage,loadLayout,saveLayout,loadGame,toMatrix,KEY,get DIR(){return DIR}};
})();

/* ===== Район внутри трассы: платформы, брусчатка, газоны, фонари, дома и пальмы (инстансинг) ===== */
window.District=(()=>{let grp=null,ground=null,cols=[],busy=Promise.resolve();
const tex=(T,draw,sz=256)=>{const c=document.createElement('canvas');c.width=c.height=sz;draw(c.getContext('2d'),sz);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
async function make(T,S,TK){
 if(grp){S.remove(grp);grp=null}if(localStorage.getItem('ht_district')==='off')return;
 cols=[];const root=grp=new T.Group(),low=localStorage.getItem('ht_q')==='low';S.add(root);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const P=TK.P,N=TK.N,C=P.filter((p,i)=>i%10===0);
 const near=(x,z)=>{let m=1e18;for(const p of C){const d=(p.x-x)**2+(p.z-z)**2;if(d<m)m=d}return Math.sqrt(m)};
 let A=0;C.forEach((p,i)=>{const q=C[(i+1)%C.length];A+=p.x*q.z-q.x*p.z});const side=A>0?1:-1;
 const K=[];let run=0;for(let i=0;i<N;i+=20){const p=P[i],q=P[(i+4)%N],l=Math.hypot(q.x-p.x,q.z-p.z)||1,nx=-(q.z-p.z)/l*side,nz=(q.x-p.x)/l*side;
  let w=130;while(w>28&&near(p.x+nx*w,p.z+nz*w)<w*.93)w-=6;
  if(K.length){const b=K[K.length-1];run+=Math.hypot(p.x-b.x,p.z-b.z)}let ow=54;while(ow>28&&near(p.x-nx*ow,p.z-nz*ow)<ow*.93)ow-=4;K.push({o:ow,x:p.x,z:p.z,y:TK.CITY,nx,nz,w,s:run})}
 const at=(k,o)=>({x:k.x+k.nx*o,y:k.y,z:k.z+k.nz*o});
 const on=(k,o)=>{const p=at(k,o);p.y=TK.ground(p.x,p.z);return p};
 /* ленты-платформы с боковиной вниз */
 function band(a,b,map,dy,col,key='w',sg=1){const v=[],uv=[],add=(p,h)=>{v.push(p.x,p.y+h,p.z);uv.push(p.x/10,p.z/10)};
  K.forEach((k,i)=>{const j=K[(i+1)%K.length],w=Math.min(k[key],j[key]);if(w<=a+1)return;const e=Math.min(b,w),q=[at(k,a*sg),at(k,e*sg),at(j,e*sg),at(j,a*sg)];
   for(const n of [0,1,2,0,2,3])add(q[n],dy);
   if(col)for(const [m,h] of [[1,dy],[2,dy],[2,-7],[1,dy],[2,-7],[1,-7]])add(q[m],h)});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.DoubleSide}));m.frustumCulled=false;root.add(m)}
 const wind=(c,amp,key,sg)=>{const v=[],uv=[];K.forEach((k,i)=>{const j=K[(i+1)%K.length];if(Math.min(k[key],j[key])<c+amp+4)return;const o=q=>(c+amp*Math.sin(q.s/65))*sg,q=[at(k,o(k)-3.5),at(k,o(k)+3.5),at(j,o(j)+3.5),at(j,o(j)-3.5)];
  for(const n of [0,1,2,0,2,3]){v.push(q[n].x,q[n].y+.35,q[n].z);uv.push(q[n].x/10,q[n].z/10)}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const m=new T.Mesh(g,new T.MeshBasicMaterial({map:pave,side:T.DoubleSide}));m.frustumCulled=false;root.add(m)};
 const pave=tex(T,(x,s)=>{x.fillStyle='#0d1024';x.fillRect(0,0,s,s);for(let r=0;r<8;r++)for(let c=-1;c<8;c++){const v=26+rnd()*20|0;x.fillStyle=`rgb(${v},${v+6},${v+32})`;x.fillRect(c*32+(r%2)*16+2,r*32+2,28,28)}x.fillStyle='#2fe6ff';x.fillRect(0,0,s,2);x.fillStyle='#ff3df2';x.fillRect(0,128,s,1)});
 const grass=tex(T,(x,s)=>{x.fillStyle='#0b3a30';x.fillRect(0,0,s,s);for(let i=0;i<2600;i++){x.strokeStyle=`hsl(${140+rnd()*30},70%,${18+rnd()*25}%)`;const a=rnd()*s,b=rnd()*s;x.beginPath();x.moveTo(a,b);x.lineTo(a+rnd()*4-2,b-3-rnd()*6);x.stroke()}});
 band(28,44,pave,-.05,true);band(44,66,pave,-.1,true);band(44,54,grass,.15,true);band(54,62,pave,0,true);band(62,130,grass,0,true);wind(98,7,'w',1);band(28,44,pave,-.05,true,'o',-1);band(44,54,grass,.15,true,'o',-1);wind(48,1,'o',-1);
 /* внутренняя часть трассы: кварталы с тротуарами, газонами и парками */
 const inside=(x,z)=>{let c=false;for(let i=0,j=C.length-1;i<C.length;j=i++){const a=C[i],b=C[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)c=!c}return c};
 /* закриваємо низ міста: стінки по зовнішніх краях площадок */
 for(const[key,max,sg]of[['w',130,1],['o',62,-1]]){const v=[];K.forEach((k,i)=>{const j=K[(i+1)%K.length],a=at(k,Math.min(k[key],max)*sg),b=at(j,Math.min(j[key],max)*sg);if(!(k[key]>28&&j[key]>28))return;
   v.push(a.x,a.y,a.z,b.x,b.y,b.z,a.x,-.6,a.z,b.x,b.y,b.z,b.x,-.6,b.z,a.x,-.6,a.z)});
  const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(v,3));root.add(new T.Mesh(cg,new T.MeshBasicMaterial({color:0x10142e,side:2})))}
 const hy=(x,z)=>{let s=0,w=0;for(const k of K){const q=1/(((k.x-x)**2+(k.z-z)**2)**2+1);s+=k.y*q;w+=q}return TK.CITY-.25};
 const xs=C.map(p=>p.x),zs=C.map(p=>p.z),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),CS=150,blocks=[],cells=new Map();
 const block=park=>tex(T,(x,S2)=>{const R=(c,a,b,w,h)=>{x.fillStyle=c;x.fillRect(a,b,w,h)};
  R('#10142a',0,0,512,512);R('#35e6ff',0,255,512,2);R('#35e6ff',255,0,2,512);          /* улица */
  R('#4a5282',24,24,464,464);x.strokeStyle='#232949';x.lineWidth=2;for(let i=24;i<=488;i+=16){x.beginPath();x.moveTo(i,24);x.lineTo(i,488);x.moveTo(24,i);x.lineTo(488,i);x.stroke()}  /* брусчатка */
  R('#ff3df2',58,58,396,396);R('#146b48',61,61,390,390);
  for(let i=0;i<5000;i++)R(`hsl(${135+rnd()*35},65%,${22+rnd()*22}%)`,61+rnd()*388,61+rnd()*388,2,4);
  const path=(f,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();f();x.stroke()};
  const A2=park?46:18;   /* размах изгибов */
  const all=()=>{x.moveTo(256,24);x.bezierCurveTo(256-A2,100,256+A2,180,256,256);x.bezierCurveTo(256-A2,332,256+A2,412,256,488);
   x.moveTo(24,256);x.bezierCurveTo(100,256+A2,180,256-A2,256,256);x.bezierCurveTo(332,256+A2,412,256-A2,488,256);
   if(park){for(let i=0;i<=120;i++){const q=i/120*Math.PI*2,r=158+20*Math.sin(q*6);x[i?'lineTo':'moveTo'](256+Math.cos(q)*r,256+Math.sin(q)*r)}
    for(const [u,v] of [[1,1],[-1,1],[-1,-1],[1,-1]]){x.moveTo(256+u*70,256+v*70);x.bezierCurveTo(256+u*170,256+v*80,256+u*90,256+v*200,256+u*232,256+v*232)}}};
  x.lineJoin=x.lineCap='round';path(all,park?30:28,'#35e6ff');path(all,park?24:22,'#59618f');
  if(park){x.fillStyle='#59618f';x.beginPath();x.arc(256,256,105,0,7);x.fill();path(()=>x.arc(256,256,105,0,7),5,'#ff3df2')}},512);
 const corner=(x,z)=>{const id=x+','+z;if(!cells.has(id))cells.set(id,inside(x,z)&&near(x,z)>35?{x,z,y:hy(x,z)}:null);return cells.get(id)};
 {const V2=[[[],[]],[[],[]]],uvq=[[0,0],[1,0],[1,1],[0,1]];let col=0;
  for(let x=x0;x<x1;x+=CS,col++){let row=0;for(let z=z0;z<z1;z+=CS,row++){const q=[corner(x,z),corner(x+CS,z),corner(x+CS,z+CS),corner(x,z+CS)];if(q.includes(null))continue;
    const park=(col*2+row)%5===0?1:0;blocks.push({x:x+CS/2,z:z+CS/2,y:(q[0].y+q[1].y+q[2].y+q[3].y)/4,park});
    for(const n of [0,1,2,0,2,3]){V2[park][0].push(q[n].x,q[n].y,q[n].z);V2[park][1].push(...uvq[n])}}}
  V2.forEach(([v,uv],park)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   const m=new T.Mesh(g,new T.MeshBasicMaterial({map:block(park),side:T.DoubleSide}));m.frustumCulled=false;root.add(m)})}
 ground=(x,z)=>near(x,z)<60?TK.ground(x,z):hy(x,z);
 const M=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),Sc=new T.Vector3(),Y=new T.Vector3(0,1,0);
 const mat=(p,ry,s)=>new T.Matrix4().compose(V.set(p.x,p.y,p.z),Q.setFromAxisAngle(Y,ry),Sc.set(s,s,s));
 function inst(geo,m,all,pre){const tiles=new Map();for(const l of all){const id=Math.floor(l.elements[12]/600)+','+Math.floor(l.elements[14]/600);(tiles.get(id)||tiles.set(id,[]).get(id)).push(l)}
  for(const [id,list] of tiles){const g=new T.BufferGeometry();g.attributes=geo.attributes;g.index=geo.index;const [a,b]=id.split(',').map(Number);
   g.boundingSphere=new T.Sphere(new T.Vector3((a+.5)*600,list[0].elements[13]+60,(b+.5)*600),560);
   const im=new T.InstancedMesh(g,m,list.length);list.forEach((l,i)=>im.setMatrixAt(i,pre?M.multiplyMatrices(l,pre):l));root.add(im)}}
 /* расстановка */
 const lamps=[],tufts=[],palms=[],houses=[],founts=[],used=[];let nl=0,np=12,nh=0,nf=120;
 const free=(p,r)=>used.every(u=>Math.hypot(u.x-p.x,u.z-p.z)>u.r+r)&&near(p.x,p.z)>30+r*.6;
 const take=(p,r)=>used.push({x:p.x,z:p.z,r});
 for(const k of K){
  if(k.s>=nf&&k.w>100){const p=at(k,76);if(on(k,50).y<TK.CITY+1.5&&free(p,22)){founts.push(p);take(p,22);nf=k.s+420}}
  if(k.s>=nl&&k.w>34){lamps.push(mat(on(k,28.5),Math.atan2(-k.nx,-k.nz),1.5));nl=k.s+34}
  if(k.s>=np&&k.w>40){const p=on(k,35+rnd()*14);if(free(p,3)){palms.push({p,ry:rnd()*6.28,s:18+rnd()*8});take(p,3)}np=k.s+20}
  if(k.w>40)for(let i=0;i<8;i++){const p=on(k,39+rnd()*Math.min(14,k.w-40));if(p.y>TK.CITY+.4)continue;p.y+=.15;tufts.push(mat(p,rnd()*3.14,.6+rnd()*.8))}
  if(k.s>=nh){for(const o of [66,106]){const p=at(k,o+rnd()*8-4);if(o+14<k.w&&on(k,o-20).y<TK.CITY+1.5&&free(p,24)){houses.push({p,ry:Math.atan2(-k.nx,-k.nz)+Math.floor(rnd()*4)*Math.PI/2,t:rnd()});take(p,24)}}nh=k.s+55}}

 /* левая (внешняя) сторона: фонари, трава, столбы с баннерами, без домов */
 const posts=[],banners=[];let ol=17,ob=40;
 for(const k of K){if(k.o<44)continue;
  if(k.s>=ol){lamps.push(mat(on(k,-28.5),Math.atan2(k.nx,k.nz),1));ol=k.s+40}
  for(let i=0;i<5;i++){const p=on(k,-(39+rnd()*(k.o-40)));if(p.y>TK.CITY+.4)continue;p.y+=.15;tufts.push(mat(p,rnd()*3.14,.6+rnd()*.8))}
  if(k.s>=ob&&window.Mods){ob=k.s+(low?400:95);const tx=k.nz*side,tz=-k.nx*side,p=on(k,-44),ry=Math.atan2(k.nx*.6-tx*.8,k.nz*.6-tz*.8);
   banners.push(mat({x:p.x,y:p.y+13,z:p.z},ry,12));
   for(const e of [-6.6,6.6]){const q={x:p.x+Math.cos(ry)*e,y:p.y,z:p.z-Math.sin(ry)*e};posts.push(mat(q,ry,1));cols.push({x:q.x,z:q.z,r:.6,y:q.y,top:q.y+23})}}}
 /* вся середина: дома по 4 на квартал, в парках большой фонтан, пальмы и кольцо фонарей */
 const glows=[];
 for(const b of blocks){const P2=(dx,dz)=>({x:b.x+dx,y:b.y+.1,z:b.z+dz}),lamp=(dx,dz,sc)=>{if(near(b.x+dx,b.z+dz)>40)lamps.push(mat(P2(dx,dz),Math.atan2(-dx,-dz),sc))},palm=(dx,dz,h)=>{const p=P2(dx,dz);if(free(p,3)){palms.push({p,ry:rnd()*6.28,s:h});take(p,3)}};
  if(b.park){const p=P2(0,0);if(free(p,26)){founts.push(p);take(p,26);glows.push(mat(p,0,1))}
   for(let i=0;i<12;i++){const a=(i+.5)*Math.PI/6;lamp(Math.cos(a)*34,Math.sin(a)*34,1.4)}
   for(let i=0;i<16;i++){const a=(i+.5)*Math.PI/8;palm(Math.cos(a)*55,Math.sin(a)*55,20+rnd()*7)}
   for(const sx of [-1,1])for(const sz of [-1,1])palm(sx*48,sz*48,24)}
  else{for(const sx of [-1,1])for(const sz of [-1,1]){const p=P2(sx*35,sz*35);if(near(p.x,p.z)>110&&free(p,24)){houses.push({p,ry:Math.floor(rnd()*4)*Math.PI/2,t:rnd()});take(p,24)}}
   for(const d of [-35,35]){lamp(d,-62,1.5);lamp(-62,d,1.5);palm(d/3,-62,19);palm(-62,d/3,19)}}}
 inst(new T.CircleGeometry(42,48).rotateX(-Math.PI/2).translate(0,.35,0),new T.MeshBasicMaterial({color:0x35e6ff,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false}),glows);
 /* низкое качество: гораздо меньше домов, фонтанов и пальм, без травинок */
 if(low){const thin=(a,n)=>{const r=a.filter((v,i)=>i%n===0);a.length=0;for(const v of r)a.push(v)};thin(houses,3);thin(founts,4);thin(palms,4);thin(lamps,2);tufts.length=0;glows.length=0}
 inst(new T.CylinderGeometry(.35,.5,23,8).translate(0,11.5,0),new T.MeshBasicMaterial({color:0x2b3570}),posts);
 inst(new T.SphereGeometry(.8,8,6).translate(0,23.3,0),new T.MeshBasicMaterial({color:0xff3df2}),posts);
 for(const p of founts)cols.push({x:p.x,z:p.z,r:27,y:p.y,top:p.y+28});
 const glow=new T.MeshBasicMaterial({color:0x7ff4ff}),post=new T.MeshBasicMaterial({color:0x232a55});
 inst(new T.CylinderGeometry(.18,.28,8,8).translate(0,4,0),post,lamps);
 inst(new T.BoxGeometry(.45,.2,2.6).translate(0,8,1.1),post,lamps);
 inst(new T.BoxGeometry(.6,.16,1.1).translate(0,7.82,2),glow,lamps);
 inst(new T.RingGeometry(.3,3,24).rotateX(-Math.PI/2).translate(0,.2,2),new T.MeshBasicMaterial({color:0x35e6ff,transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false}),lamps);
 const blade=new T.ConeGeometry(.12,.7,3).translate(0,.35,0);inst(blade,new T.MeshBasicMaterial({color:0x2fcf86}),tufts);
 {const CT=window.CITYT||(window.CITYT=[]),box=(n,x,y,z,w,h)=>CT.push({n,box:new T.Box3(new T.Vector3(x-w/2,y,z-w/2),new T.Vector3(x+w/2,y+h,z+w/2))});   /* цілі й колізія для дрона */
   for(const l of banners)box('Білборд',l.elements[12],l.elements[13]-9,l.elements[14],11,18);for(const p of founts)box('Фонтан',p.x,p.y,p.z,54,26)}
  if(window.Mods){try{if(banners.length){const b=await Mods.bannerShared();inst(b.geo,b.mat,banners)}}catch(e){console.warn('banner',e)}
  try{await Mods.fountainField(root,founts)}catch(e){console.warn('fountain',e)}}
 /* дома и пальмы из загруженных файлов */
 /* тільки власні файли з меню; ставляться на ті самі місця, що й вбудовані */
 const pn=await userModel(T,'palm'),hn=await userModel(T,'house');
 function parts(node){node.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(node),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),base=new T.Matrix4().makeTranslation(-c.x,-box.min.y,-c.z),list=[];
  node.traverse(o=>{if(o.isMesh)list.push({geo:o.geometry,mat:o.material,m:base.clone().multiply(o.matrixWorld)})});return{list,size}}
 if(pn)try{const m=pn,t=parts(m.root);for(const a of palms)cols.push({x:a.p.x,z:a.p.z,r:1,y:a.p.y,top:a.p.y+a.s});for(const q of t.list){const mm=new T.MeshBasicMaterial({map:q.mat.map,color:0xb8d8e8,alphaTest:.4,side:T.DoubleSide});inst(q.geo,mm,palms.map(a=>mat(a.p,a.ry,a.s/t.size.y)),q.m)}}catch(e){console.warn('palm',e)}
 if(hn)try{const m=hn;let n=m.root;const meshes=o=>{let c=0;o.traverse(x=>{if(x.isMesh)c++});return c};
  for(;;){const f=n.children.filter(meshes);if(f.length!==1||n.isMesh)break;n=f[0]}
  let types=n.children.filter(o=>meshes(o)&&!/flare/i.test(o.name)).map(parts).filter(t=>t.size.y>.35*Math.max(t.size.x,t.size.z));
  if(!types.length)types=[parts(n)];const H=Math.max(...types.map(t=>t.size.y)),mats=new Map();
  const conv=s=>{if(!mats.has(s))mats.set(s,new T.MeshBasicMaterial({map:s.map||s.emissiveMap,color:s.map||s.emissiveMap?0xffffff:0x26305a,side:T.DoubleSide,userData:{}}));const mm=mats.get(s);if(s.map&&s.emissiveMap)mm.userData.em=s.emissiveMap;return mm};const lit=m=>{if(m.userData.lit)return m;m.userData.lit=1;const em=m.userData.em;m.onBeforeCompile=sh=>{let add='gl_FragColor.rgb=gl_FragColor.rgb*1.7+vec3(.09,.12,.24);';if(em){sh.uniforms.em={value:em};sh.fragmentShader='uniform sampler2D em;\n'+sh.fragmentShader;add+='gl_FragColor.rgb+=texture2D(em,vUv).rgb*1.3;'}sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n'+add)};m.customProgramCacheKey=()=>em?'e':'n';return m};
  types.forEach((t,i)=>{const mine=houses.filter(h=>Math.floor(h.t*types.length)===i),k=Math.min(150/H,50/Math.max(t.size.x,t.size.z));
   for(const h of mine.slice(0,8)){const g=new T.Group(),bx=new T.Mesh(new T.BoxGeometry(t.size.x*k,t.size.y*k,t.size.z*k),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));bx.position.y=t.size.y*k/2;g.add(bx);g.position.set(h.p.x,h.p.y,h.p.z);S.add(g);((window.MADE||(window.MADE={})).house||(MADE.house=[])).push(g)}
   for(const h of mine)cols.push({x:h.p.x,z:h.p.z,r:0,hx:t.size.x*k/2,hz:t.size.z*k/2,ry:h.ry,y:h.p.y,top:h.p.y+t.size.y*k});
   for(const q of t.list)inst(q.geo,lit(conv(q.mat)),mine.map(h=>mat(h.p,h.ry,k)),q.m)})}catch(e){console.warn('houses',e)}
}
/* лёгкая коллизия: выталкивает в сторону, у крыши ставит на крышу */
function hit(p,r=2){if(!grp)return;for(const c of cols){if(p.y<c.y-3||p.y>c.top+1)continue;const dx=p.x-c.x,dz=p.z-c.z;
 if(c.hx){const R=c.hx+c.hz+r;if(Math.abs(dx)>R||Math.abs(dz)>R)continue;const cs=Math.cos(c.ry),sn=Math.sin(c.ry);let lx=dx*cs-dz*sn,lz=dx*sn+dz*cs;const ox=c.hx+r-Math.abs(lx),oz=c.hz+r-Math.abs(lz);if(ox<=0||oz<=0)continue;
  if(p.y>c.top-2){p.y=c.top+1;continue}if(ox<oz)lx+=(lx<0?-ox:ox);else lz+=(lz<0?-oz:oz);p.x=c.x+lx*cs+lz*sn;p.z=c.z-lx*sn+lz*cs;continue}
 const m=c.r+r;if(Math.abs(dx)>m||Math.abs(dz)>m)continue;const d=Math.hypot(dx,dz);if(d>=m)continue;
 if(p.y>c.top-2)p.y=c.top+1;else{p.x=c.x+(d?dx/d:1)*m;p.z=c.z+(d?dz/d:0)*m}}}
return{hit,ground:(x,z)=>grp&&ground?ground(x,z):0,build:(T,S,TK)=>busy=busy.then(()=>make(T,S,TK)).catch(e=>console.warn('district',e))}})();

/* ===== власні будинки/пальми: тільки файли, вибрані в меню в цьому запуску ===== */
/* раніше вибрані файли зберігались у браузері й підставлялись самі — прибираємо це сховище */
try{indexedDB.deleteDatabase('ht_files')}catch(e){}
/* файл просимо в меню повідомленням: при запуску з file:// кадр гри не має права читати вікно меню напряму */
function askFile(type){return new Promise(ok=>{if(parent===window)return ok(null);
 const done=f=>{removeEventListener('message',on);clearTimeout(tm);ok(f)},on=e=>{const d=e.data;if(e.source===parent&&d&&d.k==='cityfile'&&d.t===type)done(d.file||null)},tm=setTimeout(()=>done(null),3000);
 addEventListener('message',on);parent.postMessage({k:'cityask',t:type},'*')})}
async function userModel(T,type){const what=type==='house'?'Будинки':'Пальма';
 const tell=m=>{try{parent.postMessage({k:'cityerr',m:what+': '+m},'*')}catch(e){}};
 try{const buf=await xget('assets/models/'+(type==='house'?'asian_themed_low_poly_night_city_buildings.glb':'palm_tree_realistic.glb'),'arraybuffer'),L=new T.GLTFLoader();
  if(T.DRACOLoader){const d=new T.DRACOLoader();d.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/');L.setDRACOLoader(d)}
  return await new Promise((ok,no)=>L.parse(buf,'',g=>ok({root:g.scene}),no))}
 catch(e){console.warn('user model',e);tell('файл не відкрився — '+(e&&e.message||e));return null}}
