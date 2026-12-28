/* Track: трасса (форма прежняя), тёмное полотно с неоном, наклон в поворотах,
   низкий гекс-заборчик по краям, земля. Общий файл для игры (game.js) и редактора (editor.html). */
window.Track=(function(){
const TP=[[-1800,1100],[-600,1150],[900,1100],[2100,900],[2800,300],[2700,-500],[1900,-900],[1350,-1450],[1700,-2150],[1100,-2650],[100,-2500],[-300,-1800],[-900,-1300],[-1800,-1700],[-2700,-1400],[-3000,-500],[-2950,250],[-2600,850]];
const PI=Math.PI;
const FENCE_H=1.6;            /* высота заборчика, м: примерно половина высоты мото */
const BANK_MAX=.9;            /* максимальный наклон полотна (tan): ~11° */
function ntex(THREE,base,amp,fl){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,128,128);
 for(let i=0;i<2600;i++){const v=(Math.random()-.5)*2*amp;x.fillStyle=v>0?'rgba(120,150,255,'+(v/160)+')':'rgba(0,0,0,'+(-v/90)+')';x.fillRect(Math.random()*128,Math.random()*128,1+Math.random()*1.5,1+Math.random()*1.5)}
 const T=new THREE.CanvasTexture(c);T.wrapS=T.wrapT=THREE.RepeatWrapping;T.anisotropy=8;return T}
/* шестиугольная сетка — как у гекс-сферы щита (бесшовная плитка) */
function hexTex(THREE){const r=24,w=3*r,h=Math.round(Math.sqrt(3)*r),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.lineWidth=3;g.strokeStyle='#fff';g.fillStyle='rgba(255,255,255,.14)';
 const hex=(cx,cy)=>{g.beginPath();for(let k=0;k<6;k++){const a=k*PI/3,x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);k?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fill();g.stroke()};
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){hex(dx*w,dy*h);hex(dx*w+1.5*r,dy*h+h/2)}
 const T=new THREE.CanvasTexture(c);T.wrapS=T.wrapT=THREE.RepeatWrapping;T.anisotropy=4;return T}

/* земли нет: под трассой и вокруг виден космос (небо). Функция оставлена пустой, чтобы вызовы в игре/редакторе/обзоре не ломались. */
function ground(THREE,S){return null}

function build(THREE,S,opt){
 opt=opt||{};
 const pts=TP.map(p=>new THREE.Vector3(p[0]*.85,0,p[1]*.85));
 const curve=new THREE.CatmullRomCurve3(pts,true,'centripetal'),N=5000,W=24;curve.arcLengthDivisions=10000;
 const P=curve.getSpacedPoints(N).slice(0,N),ds=curve.getLength()/N;
 /* нормаль влево (NX,NZ) и направление в каждой точке */
 const NX=new Float32Array(N),NZ=new Float32Array(N),hd=new Float32Array(N);
 for(let i=0;i<N;i++){const a=P[(i+N-1)%N],b=P[(i+1)%N],tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz)||1;NX[i]=tz/l;NZ[i]=-tx/l;hd[i]=Math.atan2(-tx,-tz)}
 /* наклон полотна: в левом повороте левый край ниже, правый выше (и наоборот) */
 let bk=new Float32Array(N);
 for(let i=0;i<N;i++){const d=hd[(i+1)%N]-hd[(i+N-1)%N],w=Math.atan2(Math.sin(d),Math.cos(d));bk[i]=Math.max(-BANK_MAX,Math.min(BANK_MAX,w/(2*ds)*(opt.bankK||900)))}
 for(let pass=0;pass<3;pass++){const o=new Float32Array(N);for(let i=0;i<N;i++){let s=0;for(let k=-25;k<=25;k++)s+=bk[(i+k+N)%N];o[i]=s/51}bk=o}
 /* кут нахилу вдвічі менший: максимум ~21° замість 42° */
 for(let i=0;i<N;i++)bk[i]=Math.tan(Math.atan(bk[i])/3);
 /* де поруч інша ділянка і тротуару тісно, нахил ще менший */
 const LOW=1.6,CITY=1.0,FLAT=29.5,SWE=66,RUN=2.4,FO0=W+2;
 const C10=P.filter((p,i)=>i%10===0),gap=(x,z)=>{let m=1e18;for(const p of C10){const d=(p.x-x)**2+(p.z-z)**2;if(d<m)m=d}return Math.sqrt(m)};
 const room=[-1,1].map(s=>{const r=new Float32Array(N);for(let i=0;i<N;i+=5){let e=SWE;while(e>32&&gap(P[i].x+NX[i]*s*e,P[i].z+NZ[i]*s*e)<e*.93)e-=2;r.fill(e,i,i+5)}return r});
 {const cap=new Float32Array(N);for(let i=0;i<N;i++){const e=room[bk[i]>0?0:1][i];cap[i]=Math.min(Math.abs(bk[i]),Math.max(.07,((e-FLAT)/RUN-(LOW-CITY))/(2*FO0)))}
  const mn=new Float32Array(N);for(let i=0;i<N;i++){let m=9;for(let k=-60;k<=60;k+=5){const j=(i+k+N)%N;if(Math.abs(bk[j])>.01)m=Math.min(m,cap[j]/Math.abs(bk[j]))}mn[i]=Math.min(1,m)}
  const o=new Float32Array(N);for(let i=0;i<N;i++){let s=0;for(let k=-60;k<=60;k++)s+=mn[(i+k+N)%N];o[i]=bk[i]*s/121}bk=o}
 if(opt.flat)bk.fill(0);
  /* піднімаємо полотно, щоб нахил не заходив під місто */
  const lf=Float32Array.from(bk,v=>LOW+Math.abs(v)*(W+2));
 const asph=ntex(THREE,'#2b335e',16,0),conT=ntex(THREE,'#3a4578',12,0);
 /* полотно, разметка и неон запечены в ОДНУ текстуру: нет слоёв друг над другом — полоски не мигают, и это 1 вызов отрисовки вместо 24 */
 {const FO0=W+2,CW=1024,CH=256,c=document.createElement('canvas');c.width=CW;c.height=CH;const x=c.getContext('2d'),X=o=>(o+FO0)/(2*FO0)*CW;
  const band=(o0,o1,color,op,add,hi)=>{x.globalAlpha=op===undefined?1:op;x.globalCompositeOperation=add?'lighter':'source-over';x.fillStyle='#'+color.toString(16).padStart(6,'0');x.fillRect(X(o0),0,X(o1)-X(o0),hi?CH*hi/8:CH)};
  x.drawImage(conT.image,0,0,X(-W),CH);x.drawImage(conT.image,X(W),0,CW-X(W),CH);x.drawImage(asph.image,X(-W),0,X(W)-X(-W),CH);
  band(-W*.62,-W*.36,0,.3);band(W*.36,W*.62,0,.3);
  band(W-3.4,W-.5,0x1490ff,.22,1);band(-W+.5,-W+3.4,0xff2fd0,.22,1);
  band(W-1.2,W-.5,0x35e6ff);band(-W+.5,-W+1.2,0xff3df2);
  band(-.35,.35,0xff3df2,1,0,3);band(-W/2-.25,-W/2+.25,0x35e6ff,1,0,3);band(W/2-.25,W/2+.25,0x35e6ff,1,0,3);
  band(-W/2-2.2,-W/2+2.2,0x4a2cff,.12,1);band(W/2-2.2,W/2+2.2,0x4a2cff,.12,1);
  for(const s of[-1,1]){const r=(a,b,col,op,add,hi)=>band(Math.min(s*a,s*b),Math.max(s*a,s*b),col,op,add,hi);
   r(W,W+1.5,0x2a1a6a);r(W,W+1.5,0x7b4cff,1,0,4);r(W+1.5,W+2,0x39d0ff);r(W+1.1,W+2,0x1f9bff,.16,1)}
  const tx=new THREE.CanvasTexture(c);tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=8;
  const pos=[],uv=[],idx=[],n=N/4;
  for(let i=0;i<=n;i++){const k=(i*4)%N;for(const o of[-FO0,FO0])pos.push(P[k].x+NX[k]*o,.03+lf[k]-bk[k]*o,P[k].z+NZ[k]*o);uv.push(0,i/2,1,i/2)}
  for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const me=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tx,side:2}));me.renderOrder=-10;S.add(me)}
 /* гекс-заборчик по обоим краям */
 const FO=W+2,hx=hexTex(THREE);
 [-1,1].forEach(side=>{const o=side*FO,pos=[],uv=[],col=[],idx=[],tp=[],ti=[];
  for(let i=0;i<=N;i+=4){const k=i%N,p=P[k],x=p.x+NX[k]*o,z=p.z+NZ[k]*o,y=lf[k]-bk[k]*o,u=i*ds,m=.5+.5*Math.sin(i*.012),r=.1+.6*m,g=.65-.4*m,b=1;
   pos.push(x,y,z,x,y+FENCE_H*(1+2.5*Math.abs(bk[k])),z);uv.push(u,0,u,FENCE_H/.577);col.push(r,g,b,r,g,b);tp.push(x,y+FENCE_H*(1+2.5*Math.abs(bk[k]))-.2,z,x,y+FENCE_H*(1+2.5*Math.abs(bk[k]))+.12,z)}
  for(let i=0;i<N/4;i++){const a=i*2,b=a+2;idx.push(a,a+1,b,a+1,b+1,b);ti.push(a,a+1,b,a+1,b+1,b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);
  const w=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:hx,vertexColors:true,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,side:2,depthWrite:false}));w.renderOrder=5;w.frustumCulled=false;S.add(w);
  const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));g2.setAttribute('color',new THREE.Float32BufferAttribute(col.filter((_,j)=>true),3));
  /* верхняя неоновая кромка: те же вершины, но отдельной лентой */
  const tc=[];for(let i=0;i<=N/4;i++){tc.push(col[i*6],col[i*6+1],col[i*6+2],col[i*6],col[i*6+1],col[i*6+2])}
  g2.setAttribute('color',new THREE.Float32BufferAttribute(tc,3));g2.setIndex(ti);
  const t=new THREE.Mesh(g2,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:1,blending:THREE.AdditiveBlending,side:2,depthWrite:false}));t.renderOrder=6;t.frustumCulled=false;S.add(t)});
 const GC=250,GH=new Map();P.forEach((p,i)=>{const k=Math.floor(p.x/GC)+','+Math.floor(p.z/GC);let a=GH.get(k);if(!a)GH.set(k,a=[]);a.push(i)});
 function nd(x,z){let m=1e12;const cx=Math.floor(x/GC),cz=Math.floor(z/GC);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=GH.get((cx+i)+','+(cz+j));if(a)for(const k of a){const d=(P[k].x-x)**2+(P[k].z-z)**2;if(d<m)m=d}}return m>1e11?1e5:Math.sqrt(m)}
 function ni(x,z){let m=1e12,bi=-1;const cx=Math.floor(x/GC),cz=Math.floor(z/GC);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=GH.get((cx+i)+','+(cz+j));if(a)for(const k of a){const d=(P[k].x-x)**2+(P[k].z-z)**2;if(d<m){m=d;bi=k}}}return bi}
 /* положение поперёк трассы (влево +) и высота полотна в этой точке */
 const lat=(x,z,i)=>(x-P[i].x)*NX[i]+(z-P[i].z)*NZ[i];
 const yAt=(x,z,i)=>lf[i]-bk[i]*Math.max(-FO,Math.min(FO,lat(x,z,i)));
 /* линия старт/финиш (наклонена вместе с полотном) */
 {const c=document.createElement('canvas');c.width=64;c.height=16;const x=c.getContext('2d');for(let i=0;i<16;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#111':'#fff';x.fillRect(i*4,j*4,4,4)}
  const T=new THREE.CanvasTexture(c);T.magFilter=T.minFilter=THREE.NearestFilter;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2*W-2.4,3.2),new THREE.MeshBasicMaterial({map:T,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));m.rotation.x=-PI/2;m.renderOrder=60;
  const g=new THREE.Group(),a=P[N-1],b=P[1],tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz);g.rotation.order='YXZ';g.rotation.y=Math.atan2(tx/l,tz/l);g.rotation.z=-Math.atan(bk[0]);g.name='sline';g.position.set(P[0].x,lf[0]+.07,P[0].z);g.add(m);S.add(g)}
 /* суцільна основа під містом */
 {const fl=new THREE.Mesh(new THREE.PlaneGeometry(14000,14000),new THREE.MeshBasicMaterial({color:0x141a38,side:2}));fl.rotation.x=-PI/2;fl.position.y=-.6;fl.name='flat';S.add(fl)}
 /* ширина тротуару: чим вищий край, тим далі й пологіше спуск */
 const SW=[-1,1].map((s,n)=>{const r=new Float32Array(N);for(let i=0;i<N;i++){const h=lf[i]-bk[i]*s*FO;r[i]=Math.min(room[n][i],FLAT+Math.max(12,(h-CITY)*RUN))}
  const o=new Float32Array(N);for(let i=0;i<N;i++){let m=0;for(let k=-40;k<=40;k++)m+=r[(i+k+N)%N];o[i]=m/81}return o});
 const END=CITY+.2,ease=t=>t*t*(3-2*t);   /* м’який перехід без зламів */
 /* висота землі: полотно -> тротуар біля краю -> плавний спуск -> місто */
 function walk(x,z){const i=ni(x,z);if(i<0)return CITY;const l=lat(x,z,i),o=Math.abs(l);if(o<=FO)return yAt(x,z,i);
  const s=l>0?1:-1,h=lf[i]-bk[i]*s*FO,e=SW[s>0?1:0][i];return o<=FLAT?h:o>=e?CITY:h+(END-h)*ease((o-FLAT)/(e-FLAT))}
 /* тротуар повторює форму полотна і плавно з'єднує його з містом */
 {const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');c.fillStyle='#161c3d';c.fillRect(0,0,256,256);
  for(let r=0;r<4;r++)for(let q=0;q<4;q++){c.fillStyle=(r+q)%2?'#232d60':'#1c2450';c.fillRect(q*64+3,r*64+3,58,58)}
  c.fillStyle='#35d0ff';c.fillRect(6,0,5,256);c.fillStyle='#ff5fd2';c.fillRect(245,0,5,256);c.fillStyle='#2a6c9c';c.fillRect(0,126,256,4);
  const tx=new THREE.CanvasTexture(cv);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=4;
  const tm=new THREE.MeshBasicMaterial({map:tx,side:2}),wm=new THREE.MeshBasicMaterial({color:0x10142e,side:2}),nm=new THREE.MeshBasicMaterial({color:0x39d0ff,side:2});
  const strip=(s,f,mat)=>{const pos=[],uv=[],idx=[];for(let i=0;i<=N;i+=4){const k=i%N,p=P[k],h=lf[k]-bk[k]*s*FO,e=SW[s>0?1:0][k],q=f(h,e);
     for(const [o,y,u] of q)pos.push(p.x+NX[k]*s*o,y,p.z+NZ[k]*s*o),uv.push(u,i*ds/10)}
    for(let i=0;i<N/4;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    const m=new THREE.Mesh(g,mat);m.frustumCulled=false;S.add(m)};
  for(const s of[-1,1]){
   strip(s,h=>[[FO,h,0],[FLAT,h,1]],tm);
   for(let j=0;j<6;j++)strip(s,(h,e)=>[j,j+1].map(q=>{const t=q/6,w=e-FLAT;return[FLAT+w*t,h+(END-h)*ease(t),t*w/4]}),tm);
   strip(s,(h,e)=>[[e-.7,END+.08,0],[e,END+.05,1]],nm);
   strip(s,(h,e)=>[[e,END,0],[e,-.6,1]],wm)}}
 return{lf,CITY,ground:walk,TP,curve,N,W,P,ds,nd,ni,bk,NX,NZ,lat,yAt,FO,FENCE_H};
}
return{TP,build,ground,hexTex,ntex};
})();
