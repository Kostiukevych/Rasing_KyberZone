/* Kyber Zona: стартові вогні — летюче табло з реактивними струменями + звук (процедурний, без файлів).
   Картинка табло лежить у assets/images/kyber_lights.webp.

   KyberLights.unlock(audioCtx?)  — викликати в натисканні (розблокувати звук; можна передати готовий AudioContext)
   KyberLights.start(onGo, opts)  — запустити відлік; onGo() викликається в момент «GO!»
   KyberLights.stop()             — прибрати табло й заглушити звук
   KyberLights.setVolume(0..1)    — гучність
   KyberLights.isDocked()         — табло вже «зависло» вгорі після старту

   Після GO табло НЕ зникає: воно плавно зменшується і висить угорі екрана з працюючими струменями.
   Щоб це не гальмувало гру: у цьому режимі малюється маленький (≈300 px) полотно, база табло
   відрендерена один раз, оновлюються лише струмені (~20 кадрів/с), а погойдування робить CSS на GPU.

   opts: parent (куди додати, за замовч. body), z (z-index), top (відступ великого табло),
         maxWidth (макс. ширина великого табло), dock:false (старе поведінка: після GO табло зникає),
         dockScale (частка ширини екрана, .3), dockMax (макс. ширина, px), dockTop (відступ зверху). */
(()=>{
const SRC=new URL('../images/kyber_lights.webp',(document.currentScript&&document.currentScript.src)||location.href).href;
const IW=2083,IH=755,X=[636,839,1040,1242,1442],ROWY=[314,506],
      COL=['#ff2a1a','#ff2a1a','#ff2a1a','#ffb300','#ffb300'],GREEN='#35ff1a';
const img=new Image();img.decoding='async';img.src=SRC;   /* вантажиться у фоні одразу при завантаженні сторінки */
const ready=()=>img.complete&&img.naturalWidth>0;

function sprite(stops){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
 stops.forEach(s=>r.addColorStop(...s));g.fillStyle=r;g.fillRect(0,0,128,128);return c}
const OFF=sprite([[0,'rgba(45,55,75,.82)'],[.9,'rgba(5,8,15,.93)'],[1,'rgba(5,8,15,0)']]);
const glow=c=>sprite([[0,c+'aa'],[.4,c+'66'],[1,c+'00']]);
const GLOW={'#ff2a1a':glow('#ff2a1a'),'#ffb300':glow('#ffb300'),'#35ff1a':glow('#35ff1a'),jet:glow('#35d6ff')};
const put=(g,s,px,py,w,h=w)=>g.drawImage(s,px-w/2,py-h/2,w,h);
function scaled(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img,0,0,w,h);return c}

let styled=false;
function css(){if(styled)return;styled=true;const st=document.createElement('style');
 st.textContent='@keyframes kl-float{0%,100%{transform:translate3d(0,0,0) rotate(-.6deg)}50%{transform:translate3d(0,5px,0) rotate(.6deg)}}.kyber-dock{animation:kl-float 4.2s ease-in-out infinite}';
 document.head.appendChild(st)}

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

/* ---------- мале «зависле» табло (дешеве) ---------- */
function buildDock(opt){
 const dW=Math.round(Math.max(150,Math.min(innerWidth*(opt.dockScale||.3),opt.dockMax||300))),dk=dW/IW,dH=Math.round(IH*dk+dW*.17),dd=Math.min(devicePixelRatio||1,1.5);
 const c=document.createElement('canvas');c.className='kyber-dock';c.width=Math.round(dW*dd);c.height=Math.round(dH*dd);
 c.style.cssText=`position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + ${opt.dockTop||'4px'});width:${dW}px;height:${dH}px;margin-left:${-dW/2}px;pointer-events:none;z-index:${opt.z||50};opacity:0;transition:opacity .6s;will-change:transform,opacity`;
 /* база: табло + верхній ряд погашений + зелений ряд горить — малюється ОДИН раз */
 const base=document.createElement('canvas');base.width=c.width;base.height=c.height;
 const g=base.getContext('2d');g.setTransform(dd,0,0,dd,0,0);g.imageSmoothingQuality='high';
 g.drawImage(img,0,0,dW,IH*dk);
 for(let i=0;i<5;i++)put(g,OFF,X[i]*dk,ROWY[0]*dk,166*dk);
 g.globalCompositeOperation='lighter';
 for(let i=0;i<5;i++)put(g,GLOW[GREEN],X[i]*dk,ROWY[1]*dk,270*dk);
 g.globalCompositeOperation='source-over';
 const x=c.getContext('2d');x.setTransform(dd,0,0,dd,0,0);
 return{c,x,base,dW,dH,dk}}

let run=0,onResize=null,dockEl=null,raf=0,dock_cur=null;   /* dock_cur — активне мале табло */

function start(onGo,opt={}){
 stop();mute();unlock();css();const id=run;
 const host=opt.parent||document.body,useDock=opt.dock!==false;
 const cv=document.createElement('canvas'),x=cv.getContext('2d');
 cv.id='kyber-lights';
 const W=Math.round(Math.min(innerWidth*.96,opt.maxWidth||900,innerHeight*1.7)),k=W/IW,H=Math.round(IH*k+W*.17),dpr=Math.min(devicePixelRatio||1,1.5);
 cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
 cv.style.cssText=`position:fixed;left:50%;top:${opt.top||'6%'};width:${W}px;height:${H}px;margin-left:${-W/2}px;pointer-events:none;z-index:${opt.z||50};opacity:0;transition:opacity .5s;will-change:transform,opacity`;
 host.appendChild(cv);
 const t0=performance.now();let lit=0,goAt=0,prev=t0,big=true,board=null,dock=null,docked=false;const hit=[],P=[];

 function frame(now){
  if(id!==run||!big)return;
  const dt=Math.min((now-prev)/16.7,3),t=(now-t0)/1000;prev=now;
  /* один раз масштабуємо табло під розмір екрана — далі це просте копіювання 1:1 */
  if(!board&&ready())board=scaled(Math.round(W*dpr),Math.round(IH*k*dpr));
  /* мале табло готуємо заздалегідь, коли ще нічого не горить — щоб не було ривка в момент переходу */
  if(useDock&&!dock&&board&&t>.35)dock=buildDock(opt);
  cv.style.transform=`translate3d(0,${Math.sin(t*1.9)*W*.012}px,0) rotate(${Math.sin(t*1.1)*.6}deg)`;
  x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
  x.globalCompositeOperation='lighter';
  for(const j of [.142,.83])put(x,GLOW.jet,W*j,IH*k*.985,W*.075,W*(.1+Math.sin(now/45+j*9)*.012));
  x.globalCompositeOperation='source-over';
  if(board)x.drawImage(board,0,0,W,IH*k);
  for(let row=0;row<2;row++)for(let i=0;i<5;i++){
   const cx=X[i]*k,cy=ROWY[row]*k,c=row?GREEN:COL[i],on=row?goAt:!goAt&&i<lit;
   if(!on){put(x,OFF,cx,cy,166*k);continue}
   const age=(now-(row?goAt:hit[i]))/600;
   x.globalCompositeOperation='lighter';
   put(x,GLOW[c],cx,cy,(270+Math.sin(now/110+i)*14)*k);
   if(age<1){x.globalAlpha=1-age;x.strokeStyle=c;x.lineWidth=5*k;x.beginPath();x.arc(cx,cy,(80+age*90)*k,0,7);x.stroke();x.globalAlpha=1}
   x.globalCompositeOperation='source-over'}
  for(let n=P.length-1;n>=0;n--){const p=P[n];p.l-=.03*dt;if(p.l<=0){P.splice(n,1);continue}
   p.x+=p.vx*dt;p.y+=p.vy*dt;x.globalAlpha=p.l;x.fillStyle=p.c;x.fillRect(p.x,p.y,3,3)}
  x.globalAlpha=1;
  if(goAt){const a=Math.min((now-goAt)/250,1),sc=1+(1-a)**2*1.2;
   x.save();x.translate(W/2,IH*k+W*.075);x.scale(sc,sc);x.globalAlpha=a;
   x.font=`italic 900 ${W*.13}px system-ui`;x.textAlign='center';x.textBaseline='middle';
   x.lineWidth=W*.012;x.strokeStyle='#04350a';x.strokeText('GO!',0,0);
   x.shadowColor='#2bff00';x.shadowBlur=18;x.fillStyle='#d9ffd0';x.fillText('GO!',0,0);x.restore()}
  requestAnimationFrame(frame)}
 requestAnimationFrame(frame);

 const spark=(i,row,c)=>{for(let n=0;n<14;n++){const a=Math.random()*7,v=1+Math.random()*4;P.push({x:X[i]*k,y:ROWY[row]*k,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c})}};
 const at=(ms,f)=>setTimeout(()=>id===run&&f(),ms);
 at(30,()=>{cv.style.opacity=1});
 for(let i=0;i<5;i++)at(900+i*850,()=>{lit=i+1;hit[i]=performance.now();beep('red');spark(i,0,COL[i])});
 at(5300,()=>{goAt=performance.now();beep('go');for(let i=0;i<5;i++)spark(i,1,GREEN);if(onGo)onGo()});

 if(!useDock){at(7300,()=>cv.style.opacity=0);at(7900,stop);return}

 /* після GO: велике табло розчиняється, на його місці з'являється маленьке й лишається */
 at(7300,()=>{
  if(!dock&&ready())dock=buildDock(opt);
  if(dock){dockEl=dock.c;host.appendChild(dock.c);dock.c.classList.add('kyber-dock');
   requestAnimationFrame(()=>{if(id===run)dock.c.style.opacity=.95});
   docked=true;startDockLoop(id,dock)}
  cv.style.opacity=0});
 at(7900,()=>{big=false;cv.remove()});    /* велике полотно більше не малюється й не займає пам'ять */

 /* перебудова при повороті екрана/зміні розміру */
 onResize=()=>{if(id!==run||!docked)return;clearTimeout(onResize.t);onResize.t=setTimeout(()=>{
   if(id!==run||!docked)return;const old=dock;dock=buildDock(opt);host.appendChild(dock.c);dockEl=dock.c;dock.c.style.opacity=.95;
   cancelAnimationFrame(raf);startDockLoop(id,dock);old.c.remove()},250)};
 addEventListener('resize',onResize)}

/* струмені кожні ~45 мс (≈20 к/с): 3 виклики drawImage на маленькому полотні */
function startDockLoop(id,d){
 let last=0;const {x,dW,dH,dk,base}=d;
 const loop=now=>{
  if(id!==run||dock_cur!==d)return;
  raf=requestAnimationFrame(loop);
  if(now-last<45)return;last=now;
  x.clearRect(0,0,dW,dH);
  x.globalCompositeOperation='lighter';
  for(const j of [.142,.83])put(x,GLOW.jet,dW*j,IH*dk*.985,dW*.075,dW*(.1+Math.sin(now/45+j*9)*.012));
  x.globalCompositeOperation='source-over';
  x.drawImage(base,0,0,dW,dH)};
 dock_cur=d;cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}

function stop(){
 run++;cancelAnimationFrame(raf);dock_cur=null;mute();
 if(onResize){removeEventListener('resize',onResize);clearTimeout(onResize.t);onResize=null}
 document.querySelectorAll('#kyber-lights,.kyber-dock').forEach(e=>e.remove());dockEl=null}

window.KyberLights={start,stop,unlock,setVolume,isDocked:()=>!!dockEl&&dockEl.isConnected};
})();
