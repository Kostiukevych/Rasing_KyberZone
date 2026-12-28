if(localStorage.getItem('ht_city')==='dense')localStorage.setItem('ht_city','sparse'); /* при вході місто рідке */
const IMG={splash:'assets/images/splash.webp',city:'assets/images/city.webp',blue:'assets/images/blue.webp',violet:'assets/images/violet.webp',rider:'assets/images/rider.webp',oil:'assets/images/oil.webp',rocket:'assets/images/rocket.webp',shield:'assets/images/shield.webp',laser:'assets/images/laser.webp',back:'assets/images/back.webp'};
const $=i=>document.getElementById(i),SERVER='wss://neon-racing-server.kostiukevych31.workers.dev/ws';
const GAME_URL=''; /* впишите адрес игры в интернете, например https://ваш-сайт/index.html */
const store={get(){try{return JSON.parse(localStorage.getItem('neonUI'))||{}}catch(e){return{}}},set(){try{localStorage.setItem('neonUI',JSON.stringify(cfg))}catch(e){}}};
let cfg=store.get();cfg.pos=cfg.pos||{};
/* стандартные настройки */
const STD='{"pos":{},"lv":{"Складно":100},"ao":100,"BREAK":90,"sens":190,"ay":33,"hue":185,"vis":0,"v":{"1":{"as":99,"ay":43,"hx":51.5,"hy":59.5,"ch":-42,"up":3,"cz":-15,"cf":40},"3":{"hx":48.3,"hy":1.8,"ax":0,"as":68,"ay":51,"up":5,"d3":36,"h3":1}}}';
if(cfg.std!==1){cfg={...JSON.parse(STD),name:cfg.name,std:1};store.set()}
const G=window.GameUI={mode:'solo',bots:3,diff:'Середньо',hero:'blue',room:null,socket:null,input:{},view:3,item:0,wpn:1,onStart:null};
function go(id){document.querySelectorAll('.s').forEach(e=>e.classList.toggle('on',e.id==id))}
/* розміри файлів (байти) — для показу мегабайтів під час завантаження */
const SIZES={"menu":{"assets/images/splash.webp":82772,"assets/images/splash_w.webp":151198,"assets/images/city.webp":167134,"assets/images/rider.webp":53850,"assets/images/back.webp":83392,"assets/images/blue.webp":65318,"assets/images/violet.webp":200758,"assets/images/blue_w.webp":260026,"assets/images/violet_w.webp":248756,"assets/images/kyber_lights.webp":205698},"game":{"three.min.js":603000,"fflate.min.js":31000,"FBXLoader.js":104000,"GLTFLoader.js":96000,"DRACOLoader.js":15000,"panel_img.js":45,"track.js":13039,"sky.js":18061,"mods.js":798291,"city.js":29438,"game.js":58383,"weapons.js":43065,"sim.js":81100}};
const MB=n=>(n/1048576).toFixed(1);
let artKey='splash';
const art=k=>`url(assets/images/${k}${innerWidth>innerHeight?'_w':''}.webp)`;
function setArt(k){artKey=k;$('load').style.backgroundImage=art(k)}
['resize','orientationchange'].forEach(n=>addEventListener(n,()=>setTimeout(()=>{$('load').style.backgroundImage=art(artKey)},150)));
function bar(p,have,total){$('fill').style.width=p+'%';$('rider').style.left=p+'%';$('pct').textContent=(total?MB(have)+' / '+MB(total)+' МБ · ':'')+(p|0)+'%'}
function loading(done){go('load');setArt('splash');
 const list=Object.keys(SIZES.menu||{}),total=list.reduce((a,f)=>a+SIZES.menu[f],0);let have=0,left=list.length,t0=performance.now();
 list.forEach(f=>{const i=new Image();i.onload=()=>{have+=SIZES.menu[f];left--};i.onerror=()=>left--;i.src=f});
 (function step(n){const p=Math.min(1,(n-t0)/2500,total?have/total:1);bar(p*100,have,total);(n-t0<2500||left>0)&&n-t0<12000?requestAnimationFrame(step):done()})(t0)}
/* гра: рахуємо файли, які двигун справді вже прочитав */
let got=new Set(),gotB=0,allB=0;
function loadStart(){const E=SIZES.game||{};got=new Set();gotB=0;
 const userB=Object.values(window.USERFILES||{}).reduce((a,f)=>a+(f.size||0),0)+Object.values(VM).reduce((a,b)=>a+(b.byteLength||0),0);
 allB=Object.values(E).reduce((a,n)=>a+n,0)+userB;bar(0,0,allB)}
function loadFile(f){return;const n=(SIZES.game||{})[f];if(!n||got.has(f))return;got.add(f);gotB+=n;bar(Math.min(95,gotB/allB*100),gotB,allB)}
$('rider').src=IMG.rider;['main','solo','room','chars'].forEach(i=>$(i).style.backgroundImage=`url(${IMG.city})`);
document.querySelectorAll('.char').forEach(c=>{c.src=IMG[c.dataset.c];c.onclick=()=>{G.hero=c.dataset.c;document.querySelectorAll('.char').forEach(x=>x.classList.toggle('sel',x==c))}});
function choice(box,list,key){list.forEach(v=>{const b=document.createElement('button');b.className='b'+(G[key]===v?' sel':'');b.textContent=v;b.onclick=()=>{G[key]=v;[...$(box).children].forEach(x=>x.classList.toggle('sel',x==b))};$(box).append(b)})}
$('play').remove();choice('bots',[0,1,2,3,4,5],'bots');
{const t=document.createElement('div');t.textContent='Кола';const r=document.createElement('div');r.className='row';r.id='laps';$('setup').append(t,r);G.laps=cfg.laps||3;choice('laps',[1,2,3,4,5],'laps');[...r.children].forEach(b=>b.addEventListener('click',()=>{cfg.laps=G.laps;store.set()}))}
choice('diff',['Легко','Середньо','Складно'],'diff');
cfg.lv=cfg.lv||{};
for(const[o,n]of[['\u0421\u0440\u0435\u0434\u043d\u0435','Середньо'],['\u0421\u043b\u043e\u0436\u043d\u043e','Складно']])if(o!==n&&o in cfg.lv){cfg.lv[n]=cfg.lv[o];delete cfg.lv[o]}$('diff').className='lvs';[...$('diff').children].forEach(b=>{const name=b.textContent,row=document.createElement('div'),s=document.createElement('input'),v=document.createElement('i');row.className='lv';
 s.type='range';s.min=0;s.max=100;s.value=cfg.lv[name]??50;const show=()=>{v.textContent=s.value+'%';s.style.setProperty('--p',s.value+'%')};show();
 s.oninput=()=>{cfg.lv[name]=+s.value;show();store.set();if(G.diff!==name)b.click()};
 const pick=b.onclick;b.onclick=()=>{pick();[...$('diff').querySelectorAll('.b')].forEach(x=>x.classList.toggle('sel',x==b))};
 $('diff').append(row);row.append(b,s,v)});
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{if(b.dataset.go=='main'){G.mode='solo';G.socket&&G.socket.close();G.room=null}if(b.dataset.go=='solo'){const max=G.mode=='online'?4:5,list=[...$('bots').children];list[5].style.display=max<5?'none':'';if(G.bots>max)list[max].click()}go(b.dataset.go)});
function join(code){G.mode='online';G.room=code;$('code').textContent='Код кімнати: '+code;go('room');$('net').textContent='Підключення…';
 try{G.socket&&G.socket.close();const w=G.socket=new WebSocket(SERVER+'?room='+code);w.onopen=()=>$('net').textContent='● Сервер підключено';w.onerror=()=>$('net').textContent='Немає звʼязку з сервером'}catch(e){$('net').textContent='Немає звʼязку з сервером'}}
$('create').onclick=()=>join(Math.random().toString(36).slice(2,8).toUpperCase());
$('share').onclick=async()=>{const base=GAME_URL||(location.protocol.startsWith('http')?location.href.split(/[?#]/)[0]:'');
 if(!base){$('net').textContent='Спочатку розмістіть гру в інтернеті та впишіть GAME_URL';return}
 const url=base+'?room='+G.room;
 try{if(navigator.share)await navigator.share({title:'Neon Race',text:'Залітай до мене на перегони!',url});else{await navigator.clipboard.writeText(url);$('net').textContent='Запрошення скопійовано'}}catch(e){}};
let AX=null,ldT=0,waiting=false;
$('start').onclick=()=>{try{AX=AX||new(window.AudioContext||window.webkitAudioContext)();AX.resume();if(window.KyberLights){KyberLights.unlock(AX);KyberLights.setVolume((cfg.snd??100)/100)}}catch(e){}
 G.name=$('nick').value.trim()||'Гравець';cfg.name=$('nick').value.trim();store.set();$('nick').blur();
 go('game');$('load').classList.add('on');setArt(G.hero);waiting=true;clearInterval(ldT);
 bar(0,0,0);preload(()=>{startPlay();G.onStart&&G.onStart(G)})};
/* справжнє завантаження: рахуємо байти, які реально прийшли */
async function preload(done){
 const cdn='https://cdn.jsdelivr.net/npm/three@0.128.0/',ex={'three.min.js':'build/three.min.js','fflate.min.js':'examples/js/libs/fflate.min.js','FBXLoader.js':'examples/js/loaders/FBXLoader.js','GLTFLoader.js':'examples/js/loaders/GLTFLoader.js','DRACOLoader.js':'examples/js/loaders/DRACOLoader.js'};
 const list=Object.entries(SIZES.game).map(([f,n])=>({u:ex[f]?['game/assets/js/lib/'+f,cdn+ex[f]]:['game/assets/js/'+f],size:n,got:0}));
 const models=['starter_girl.glb'];models.push('MotoDeva.glb','MotoDiva.glb');
 models.forEach(f=>list.push({u:['game/assets/models/'+f],size:0,got:0}));
 const show=()=>{const t=list.reduce((a,x)=>a+Math.max(x.size,x.got),0),h=list.reduce((a,x)=>a+x.got,0);allB=t;bar(t?Math.min(99,h/t*100):0,h,t)};
 await Promise.all(list.map(async x=>{try{const r=await fetch(x.u[0],{method:'HEAD'});if(r.ok)x.size=Math.max(x.size,+r.headers.get('content-length')||0)}catch(e){}}));show();
 for(const x of list){for(const u of x.u){try{const r=await fetch(u);if(!r.ok)continue;
   if(r.body){const rd=r.body.getReader();for(;;){const{done:end,value}=await rd.read();if(end)break;x.got+=value.length;show()}}else x.got=(await r.arrayBuffer()).byteLength;
   x.size=x.got;show();break}catch(e){x.got=0}}}
 allB=list.reduce((a,x)=>a+x.got,0);done()}
addEventListener('message',e=>{const d=e.data;if(!d||!waiting||e.source!==$('engine').contentWindow)return;
 if(d.k==='prog'){loadFile(d.f);return}
 if(d.k==='nomodel'&&VM[G.hero]){post({k:'model',buf:VM[G.hero],name:VN_[G.hero]+'.glb',slot:0});return}
 if(d.k==='nomodel'||d.k==='badmodel'){waiting=false;clearInterval(ldT);$('load').classList.remove('on');$('engine').src='about:blank';go('chars');mmsg.textContent=d.k==='badmodel'?'Файл моделі не відкрився, завантажте інший':'Не знайдено файл game/assets/models/'+VN_[G.hero]+'.glb'}
 if(d.k==='ready'){waiting=false;clearInterval(ldT);bar(100,allB,allB);$('load').classList.remove('on');const o=G.hero=='blue'?'violet':'blue';fetch('game/assets/models/'+VN_[o]+'.glb').then(r=>r.ok?r.arrayBuffer():null).then(buf=>buf&&post({k:'botmodel',buf,name:VN_[o]+'.glb'})).catch(()=>{});const go_=()=>{const L=window.KyberLights;post({k:'startseq',lights:!!L});L&&L.start(()=>post({k:'go'}),{parent:$('game'),z:5,top:'4%'})};window.RaceNet&&RaceNet.gate?RaceNet.gate(go_):go_()}});
/* управление: id, подпись, x%, y% */
const BTN=[['left','◀',9,82],['right','▶',24,82],['gas','ГАЗ',91,80],['brake','ГАЛЬМО',80,82],['nitro','НІТРО',91,62],['fire','ВОГОНЬ',77,66],
['i1','',25,93],['i2','',40,93],['i3','',55,93],['i4','',70,93],['i5','',55,84],['view','ВИД 3',63,9],['rear','ЗАД',40,9],['zoom','',32,9]];
let pick=null,drag=null;const el={};
/* ===== адаптивна розкладка: окремо для вертикального й горизонтального екрана ===== */
if(cfg.lay!==2){cfg.pos={};cfg.posP={};cfg.lay=2;store.set()}
const port=()=>innerHeight>innerWidth,P=()=>port()?(cfg.posP||(cfg.posP={})):(cfg.pos||(cfg.pos={}));
const probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';document.body.append(probe);
function auto(){const W=innerWidth,H=innerHeight,s=getComputedStyle(probe),sr=parseFloat(s.paddingRight)||0,sb=parseFloat(s.paddingBottom)||0,sl=parseFloat(s.paddingLeft)||0,st=parseFloat(s.paddingTop)||0;
 const u=Math.round(Math.max(54,Math.min(128,port()?W*.19:H*.17))),g=Math.max(8,u*.12),L=sl+g,B=H-sb-g,Rr=W-sr-g,o={};
 const set=(id,x,y,size,k)=>o[id]={x:x/W*100,y:y/H*100,k:k||100,size};
 set('left',L+u/2,B-u/2);set('right',L+u*1.5+g,B-u/2);
 let y=B;for(const[id,w,r]of[['brake',.94,.69],['gas',1,.54],['nitro',.94,.69],['fire',1.29,.69]]){const h=u*w*r;set(id,Rr-u*.65,y-h/2);y-=h+g*.7}
 const free=port()?W-sl-sr-u*1.29-g*3:W-sl-sr-u*4-g*6,ic=Math.round(Math.max(36,Math.min(84,u*.8,free/5-4)));
 const low=localStorage.getItem('ht_joy')==='1'?u*1.65:u;/* джойстик вищий за стрілки */
 const iy=port()?B-low-g-ic/2:B-ic/2,x0=port()?L+ic/2:W/2-(ic+4)*2;
 ['i1','i2','i3','i4','i5'].forEach((id,i)=>set(id,x0+i*(ic+4),iy,ic));
 const v=Math.round(Math.max(48,Math.min(80,u*.75))),vy=(port()?iy-ic/2:B-low)-g-v/2;set('view',L+v/2,vy,v);
 set('rear',L+v/2,port()?vy-v*1.5-g*2-56*Math.max(.65,Math.min(1,u/100)):vy-v-g,v);
 const zk=Math.max(.65,Math.min(1,u/100));
 set('zoom',L+64*zk,port()?vy-v/2-g-28*zk:st+66+28*zk,0,zk*100);
 o.u=u;const j=document.getElementById('jm');if(j){j.style.left=(L+v+g)+'px';j.style.top=(vy-23)+'px'}return o}
function place(id){const e=el[id],a=auto(),d=a[id],p=P()[id]||{x:d.x,y:d.y,k:d.k};$('game').style.setProperty('--u',a.u+'px');e.style.left=p.x+'%';e.style.top=p.y+'%';e.style.setProperty('--k',p.k/100);
 if(d.size){e.style.width=e.style.height=d.size+'px'}return p}
const editing=()=>$('game').classList.contains('edit');
BTN.forEach(([id,label])=>{const e=el[id]=document.createElement('div');e.className='c';e.id=id;e.textContent=label;$('game').append(e);place(id);
 e.onpointerdown=ev=>{ev.preventDefault();e.setPointerCapture(ev.pointerId);
  if(editing()){drag=id;pick&&el[pick].classList.remove('pick');pick=id;e.classList.add('pick');$('bs').value=(P()[id]||{}).k||place(id).k;return}
  if(id=='zoom'){const r=e.getBoundingClientRect();post({k:'hsz',d:ev.clientX<r.left+r.width/2?-1:1});$('sens').value=cfg.sens||100;$('ao2').value=cfg.ao||90;store.set();return}
  e.classList.add('d');G.input[id]=true;
  if(id=='view')post({k:'view'});if(id=='rear')post({k:'rear',on:true});if(id=='i1'||id=='i4')G.input.fire=true;if(id=='i5')G.input.nitro=true;
  if(id[0]=='i'&&R){if(id=='i1'||id=='i4')G.wpn=+id[1];if(id=='i2')R.sh++;if(id=='i3')R.oil++}};
 e.onpointermove=ev=>{if(drag!=id)return;const p=place(id);P()[id]={k:p.k,x:Math.max(4,Math.min(96,ev.clientX/innerWidth*100)),y:Math.max(5,Math.min(95,ev.clientY/innerHeight*100))};place(id)};
 e.onpointerup=e.onpointercancel=()=>{drag=null;e.classList.remove('d');G.input[id]=false;if(id=='rear')post({k:'rear',on:false});if(id=='i1'||id=='i4')G.input.fire=false;if(id=='i5')G.input.nitro=false;store.set()}});
/* масштаб вашего спидометра: CSS-переменная --speedo-scale, GameUI.speedoScale и GameUI.onSpeedoScale(k) */
function speedo(){const k=G.speedoScale=(cfg.ss||100)/100;document.documentElement.style.setProperty('--speedo-scale',k);G.onSpeedoScale&&G.onSpeedoScale(k)}
const LOCK={TIME:.5,NEAR:19,BREAK:60,DODGE:350};
function sliders(){for(const k in LOCK)$(k).value=LockOn[k]=cfg[k]??LOCK[k];speedo();$('as').value=cfg.as||100;$('ao').value=cfg.ao||90;LockOn.R=34*$('as').value/100;LockOn.cache={};$('aim').style.opacity=$('aim2').style.opacity=1;BTN.forEach(b=>place(b[0]))}
['as','ao','as2','ao2'].forEach(i=>$(i).oninput=()=>{cfg[i.replace('2','')]=+$(i).value;sliders();store.set()});
$('bs').oninput=()=>{if(!pick)return;const p=place(pick);P()[pick]={x:p.x,y:p.y,k:+$('bs').value};place(pick);store.set()};
$('done').onclick=()=>{$('game').classList.remove('edit');pick&&el[pick].classList.remove('pick');pick=null;if(fromMenu){fromMenu=false;go('main')}};
const cy=h=>h*(cfg.ay||50)/100,post=d=>$('engine').contentWindow.postMessage(d,'*');
function look2(){LockOn.color=`hsl(${cfg.hue??185},100%,65%)`;LockOn.boost=cfg.vis||0;LockOn.cache={};$('hue').value=cfg.hue??185;$('snd').value=cfg.snd??100}
$('hue').oninput=$('ay').oninput=e=>{cfg[e.target.id]=+e.target.value;look2();store.set()};look2();
$('snd').oninput=()=>{cfg.snd=+$('snd').value;store.set();post({k:'vol',v:cfg.snd});window.KyberLights&&KyberLights.setVolume(cfg.snd/100)};
addEventListener('pointerdown',()=>{try{$('engine').contentWindow.kick()}catch(e){}},true);
$('reset').onclick=()=>{cfg={...JSON.parse(STD),name:cfg.name,std:1};store.set();sliders();look2()};sliders();
$('burger').onclick=()=>$('drawer').classList.add('on');$('close').onclick=()=>$('drawer').classList.remove('on');
$('layout').onclick=()=>{fromMenu=true;$('drawer').classList.remove('on');go('game');$('game').classList.add('edit');$('game').style.backgroundImage=`url(${IMG.city})`};
/* свои значки: впишите сюда картинки, например ICONS={gas:'gas.png',nitro:'nitro.png'} */
const ICONS={i1:IMG.rocket,i2:IMG.shield,i3:IMG.oil,i4:IMG.laser,i5:'assets/images/btn/nitro.webp'};for(const id in ICONS){el[id].textContent='';el[id].classList.add('ic');el[id].style.alignItems='flex-end';el[id].style.textShadow='0 0 4px #000,0 0 6px #000';el[id].style.fontSize='18px';el[id].style.backgroundImage=`url(${ICONS[id]})`}
el.zoom.innerHTML='<span>−</span><span>+</span>';
/* прицел «Захват цели»: игра задаёт GameUI.targets = [{id,x,y,size,visible,battery,name,items}] */
let prev=performance.now();(function aimLoop(now){const dt=Math.max(0,Math.min((now-prev)/1000,.05));prev=now;
 const game=$('game').classList.contains('on'),menu=$('drawer').classList.contains('on')&&$('main').classList.contains('on');
 if(game&&R)track(dt,now);
 if(game||menu){const c=$(game?'aim':'aim2'),k=1,w=game?innerWidth:160,hh=game?innerHeight:135;
  if(c.width!=Math.round(w*k)||c.height!=Math.round(hh*k)){c.width=w*k;c.height=hh*k}
  const x=c.getContext('2d');x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,w,hh);
  const back=game&&S3&&S3.rear;if(game&&!editing()&&!back)LockOn.update(dt,...anchor(w,hh),G.targets||[]);else{LockOn.t+=dt;LockOn.state='idle';LockOn.target=null;LockOn.lockedId=null;LockOn.progress=0;LockOn.lost=0}
  if(!back)drawAim(x,w,hh,game)}
 if(game&&editing())honey(now/1000);
 requestAnimationFrame(aimLoop)})(prev);
let fromMenu=false,asked=0;
$('gear').onclick=()=>{if(editing())$('done').click();else{G.input={};$('game').classList.add('edit')}};
$('back').onclick=()=>{waiting=false;clearInterval(ldT);const b=$('back');if(!asked){b.textContent='Вийти?';b.classList.add('ask');asked=setTimeout(()=>{asked=0;b.textContent='‹';b.classList.remove('ask')},2000);return}
 clearTimeout(asked);asked=0;b.textContent='‹';b.classList.remove('ask');exitGame()};
/* фініш гонки: підсумок і вибір */
function finish(d){closeFinish();G.input={};const w=document.createElement('div');w.id='fin';
 w.style.cssText='position:absolute;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#04021ad9;color:#fff;font:600 16px system-ui;text-align:center';
 const add=(tag,t,css)=>{const e=document.createElement(tag);e.textContent=t;e.style.cssText=css;w.appendChild(e);return e};
 add('div',d.place===1?'🏆 ПЕРЕМОГА!':'🏁 ФІНІШ','font:800 34px system-ui;color:#7ff6ff;text-shadow:0 0 14px #0ef');
 add('div','Місце: '+d.place+' з '+d.total,'font-size:22px');
 add('div','Кіл: '+d.laps+' · час '+Math.floor(d.time/60)+':'+(d.time%60).toFixed(1).padStart(4,'0'),'');
 const btn='width:min(280px,80%);padding:14px;border:1px solid #35d0ff;border-radius:14px;background:#0a2050;color:#7ff6ff;font:bold 17px system-ui';
 if(G.mode!=='online')Object.assign(add('button','🔁 Заново',''),{className:'b'}).onclick=()=>{closeFinish();$('start').onclick()};
 Object.assign(add('button','🚪 Вийти',''),{className:'b'}).onclick=()=>exitGame();
 $('game').append(w)}
function closeFinish(){const f=$('fin');if(f)f.remove()}
function exitGame(){window.KyberLights&&KyberLights.stop();window.RaceNet&&RaceNet.end();closeFinish();waiting=false;clearInterval(ldT);fromMenu=false;$('done').click();$('engine').src='about:blank';R=null;G.input={};G.mode='solo';G.room=null;G.socket&&G.socket.close();G.onExit&&G.onExit();go('main')};
/* голографические соты волной под окном настройки */
function honey(t){const c=$('hex'),w=c.clientWidth,hh=c.clientHeight;if(c.width!=w||c.height!=hh){c.width=w;c.height=hh}const x=c.getContext('2d');x.clearRect(0,0,w,hh);x.lineWidth=1.2;
 for(let r=0,y=0;y<hh+14;r++,y+=18)for(let px=(r%2)*10.4;px<w+14;px+=20.8){const v=Math.pow(.5+.5*Math.sin(px*.035+y*.028-t*3),3),col=`hsl(${190+90*(.5+.5*Math.sin(px*.012+t))},100%,65%)`;
  x.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6;x.lineTo(px+11*Math.cos(a),y+11*Math.sin(a))}x.closePath();
  x.fillStyle=x.strokeStyle=col;x.globalAlpha=v*.22;x.fill();x.globalAlpha=.12+v*.6;x.stroke()}}
$('sens').oninput=()=>{cfg.sens=+$('sens').value;store.set()};
for(const k in LOCK)$(k).oninput=()=>{cfg[k]=LockOn[k]=+$(k).value;store.set()};
/* ===== ТРАССА ===== */
const cityImg=new Image(),riderImg=new Image();cityImg.src=IMG.city;riderImg.src=IMG.back;
let R=null,camX=0,camY=0,px=null,py=null;const ITEMS=['rocket','shield','oil','laser'];
function race(){const lv=cfg.lv[G.diff]??50,base={'Легко':130,'Середньо':170,'Складно':205}[G.diff]*(.85+lv*.003);G.level=lv;camX=camY=0;G.wpn=0;const hs=window.RaceNet?RaceNet.humans():[];
 R={base,sh:0,oil:0,hurt:0,msg:'',msgT:0,bots:Array.from({length:G.bots+hs.length},(_,i)=>{const h=hs[i],k=i-hs.length;return h?{id:i,name:h.name,human:true,got:[]}:{id:i,name:'Bot '+(k+1),got:[0,1].map(n=>({type:ITEMS[(k+n)%4],at:performance.now()-n*7000}))}})}}
const NAMES={nitro:'нітро +40% на 1 хвилину',energy_cannon:'енергогармата',armor_shield:'щит (натисни значок)',lightning_battery:'енергія — батарея повна',rocket_launcher:'ракетниця',oil_canister:'мастило (натисни значок)'};
const SLOTS={i1:'rocket_launcher',i2:'armor_shield',i3:'oil_canister',i4:'energy_cannon',i5:'nitro'};
/* значок есть только пока предмет подобран; цифра — сколько секунд осталось */
function inventory(){const inv=(S3&&S3.inv)||{};for(const id in SLOTS){const e=el[id],left=inv[SLOTS[id]]||0;e.style.display=editing()||left>0?'flex':'none';
 const t=left>0?String(Math.ceil(left)):'';if(e.textContent!==t)e.textContent=t;
 e.classList.toggle('pick',(id=='i1'&&S3&&S3.wpn==1)||(id=='i4'&&S3&&S3.wpn==4)||(id=='i2'&&!!(S3&&S3.sh)))}}
/* события боя из игры */
function battle(d){if(!R)return;if(d.t==='finish'){finish(d);return}const note=(t,s=1.6)=>{R.msg=t;R.msgT=s};
 if(d.t==='nethit'){window.RaceNet&&RaceNet.hit(d);note('Влучання по '+(R.bots[d.n]?R.bots[d.n].name:'суперниках')+'!',1.2);return}
 if(d.t==='hit'){R.hurt=.5;note('У тебе влучили!')}
 if(d.t==='dead'){R.hurt=1;note('Батарея сіла. Зупинись на 10 секунд — зарядиться',5)}
 if(d.t==='block')note('Щит відбив постріл');
 if(d.t==='myoil')note('Тебе занесло на мастилі!',2);
 if(d.t==='cd')note('Мастило буде готове через '+d.s+' с',1.2);
 if(d.t==='pick')note('Підібрано: '+NAMES[d.n],1.6);
 if(d.t==='oil')note(R.bots[d.n].name+' занесло на мастилі!',2);
 if(d.t==='kill')note(R.bots[d.n].name+' вибито!',2)}
const road=$('road');road.onpointerdown=e=>{px=e.clientX;py=e.clientY;road.setPointerCapture(e.pointerId)};
road.onpointermove=e=>{if(px===null)return;const s=(cfg.sens||100)/100;lx+=(e.clientX-px)*s;ly+=(e.clientY-py)*s;px=e.clientX;py=e.clientY};
let tap=null;road.addEventListener('pointerdown',e=>tap=[e.clientX,e.clientY]);
road.onpointerup=e=>{px=null;const r=S3&&S3.hr;if(r&&tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])<12){const fx=(e.clientX-r[0])/r[2],fy=(e.clientY-r[1])/r[3];if(fx>=0&&fx<=1&&fy>=0&&fy<=1)post({k:'hudtap',fx,fy})}tap=null};road.onpointercancel=()=>{px=null;tap=null};
let lx=0,ly=0,S3=null;const need=new Set();
addEventListener('message',e=>{if(e.source===$('engine').contentWindow&&e.data&&e.data.k==='s')S3=e.data;if(e.source===$('engine').contentWindow&&e.data&&e.data.k==='ev')battle(e.data);if(e.data&&e.source===$('engine').contentWindow){const road=()=>$('road').style.display=need.size?'none':'';if(e.data.k==='sndask'){need.add('s');road()}if(e.data.k==='sndok'){need.delete('s');road();post({k:'vol',v:cfg.snd??100})}if(e.data.k==='nomodel'){if(models[sel]||models[1]||models[2]){const m=models[sel]||models[1]||models[2];post({k:'model',buf:m.buf,name:m.name,slot:models[sel]?sel:(models[1]?1:2)})}else{need.add('m');road()}}if(e.data.k==='modelok'){need.delete('m');road();if(e.data.buf)keep(1,e.data.name,e.data.buf)}}});
function startPlay(){window.KyberLights&&KyberLights.stop();need.clear();$('road').style.display='';$('game').style.backgroundImage='none';S3=null;
 race();$('engine').src='game/index.html?m='+(G.hero=='blue'?'MotoDeva':'MotoDiva')+(VM[G.hero]?'&ext':'')}
function track(dt,now){inventory();const W=innerWidth,H=innerHeight,I=G.input;if(road.width!=W||road.height!=H){road.width=W;road.height=H}
 const g=road.getContext('2d');g.clearRect(0,0,W,H);
 const sway=(G.diff=='Складно'?.2:.05)+(G.level??50)/400;
 R.hurt-=dt;R.msgT-=dt;
 $('engine').contentWindow.postMessage({k:'in',inp:I,tune:tune(),look:[lx,ly],bots:{on:G.mode=='online',laps:G.laps,n:R.bots.length,diff:G.diff,lv:G.level,base:R.base,sway},rem:window.RaceNet?RaceNet.rem():null,wpn:G.wpn,fire:!!I.fire,tgt:LockOn.lockedId,sh:R.sh,oil:R.oil},'*');lx=ly=0;
 if(!S3){g.fillStyle='#0ef';g.textAlign='center';g.font='700 16px system-ui';g.fillText('Завантаження траси…',W/2,H*.4);return}
 const list=[];
 R.bots.map((b,i)=>[b,S3.bots[i]]).filter(([,p])=>p&&p.ok).forEach(([b,p])=>{const hh=Math.min(p.h,H*.34);
  list.push({id:b.id,x:p.x,y:p.y-hh/2,top:p.y-hh,size:hh,visible:p.bat>0&&p.x>0&&p.x<W,battery:p.bat,dist:p.d,name:b.name,holo:riderImg,items:b.got.map(o=>({type:o.type,age:(now-o.at)/1000}))})});
 G.targets=list;for(const o of list)if(o.x>0&&o.x<W)tag(g,o.x,o.top,(o.battery>0?o.name+' · '+o.dist+' м':o.name+' · '+o.dist+' м — розряджений'),Math.min(1,.55+o.size/H));
 el.view.textContent=S3.vw;el.rear.classList.toggle('pick',!!S3.rear);
 if(S3.rear){const rows=['ПОГЛЯД НАЗАД',...((S3.back||[]).length?S3.back.map(([i,d])=>(R.bots[i]?R.bots[i].name:'Бот')+' — позаду '+d+' м'):['позаду нікого'])];
  g.save();g.textAlign='center';g.shadowColor='#000';g.shadowBlur=5;rows.forEach((s,i)=>{g.font=(i?'600 16px':'700 14px')+' system-ui';g.fillStyle=i?'#fff':'#7fff00';g.fillText(s,W/2,H*.17+i*22)});g.restore()}if(S3.t3&&S3.me.ok&&!S3.rear){tag(g,S3.hd.x,S3.hd.y,G.name,1,S3.ang)}
 if(R.hurt>0){const q=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.65);q.addColorStop(0,'rgba(255,20,60,0)');q.addColorStop(1,`rgba(255,20,60,${Math.min(.6,R.hurt)})`);g.fillStyle=q;g.fillRect(0,0,W,H)}
 if(R.msgT>0){g.save();g.font='700 15px system-ui';g.textAlign='center';g.shadowColor='#000';g.shadowBlur=5;g.fillStyle='#fff';g.fillText(R.msg,W/2,H*.36,W-20);g.restore()}
}
$('nick').value=cfg.name||'';
/* салатовая метка с именем */
function tag(g,x,y,text,k,ang){g.save();g.translate(x,y);g.rotate(ang||0);g.font=`600 ${Math.max(10,13*k)}px system-ui`;g.textAlign='center';g.shadowColor='#000';g.shadowBlur=4;g.fillStyle='#7fff00';g.fillText(text,0,-8);g.restore()}
const invited=new URLSearchParams(location.search).get('room');
loading(()=>invited?join(invited.replace(/[^\w-]/g,'')):go('main'));

/* отдельные настройки для 1-го и 3-го лица */
cfg.v=cfg.v||{};
const vk=()=>S3&&S3.t3?3:1,V=()=>cfg.v[vk()]||(cfg.v[vk()]={});
function anchor(w,h){const k=vk(),u=cfg.v[k]||{},ax=(u.ax||0)/100*w,R=34*(u.as??cfg.as??100)/100;
 if(LockOn.R!==R){LockOn.R=R;LockOn.cache={}}
 if(k==3&&S3&&S3.hd){const d=(u.up??8)/100*h,a=S3.ang;return[S3.hd.x+ax*Math.cos(a)+d*Math.sin(a),S3.hd.y+ax*Math.sin(a)-d*Math.cos(a)]}
 return[w/2+ax,h*(u.ay??50)/100]}
function drawAim(x,w,h,game){if(!game)return LockOn.draw(x,w/2,h/2);const[a,b]=anchor(w,h);
 if(LockOn.state!=='idle'||!S3)return LockOn.draw(x,a,b);x.save();x.translate(a,b);x.rotate(S3.ang||0);LockOn.draw(x,0,0);x.restore()}
const FIELDS=[['as','Приціл: розмір',40,250,100],['ax','Приціл: ліворуч/праворуч',-40,40,0],['ay','1-ша особа: висота прицілу',15,80,50],['up','3-тя особа: приціл над головою',-20,40,8],['ch','1-ша особа: камера вище/нижче',-60,80,0],['cz','1-ша особа: камера вперед/назад',-100,100,0],['cf','1-ша особа: кут огляду',-30,40,0],['zm','Приціл: наближення (зум)',100,300,100],['d3','3-тя особа: камера далі',-200,400,0],['h3','3-тя особа: камера вище',-100,250,0],['gx','Гармати: далі від байка',-30,40,0],['gy','Гармати: вище/нижче',-40,60,0],['gz','Гармати: вперед/назад',-80,80,0]];
const box=document.querySelector('#edit .in');$('ay').parentNode.remove();$('as2').parentNode.remove();
const extra=document.createElement('div');box.append(extra);
for(const[id,title,min,max,def]of FIELDS){const l=document.createElement('label');l.innerHTML=title+`<input type="range" id="t_${id}" min="${min}" max="${max}">`;extra.append(l);l.lastChild.dataset.def=def;l.lastChild.oninput=e=>{V()[id]=+e.target.value;store.set()}}
const fill=()=>FIELDS.forEach(([id,,,,def])=>$('t_'+id).value=V()[id]??def);
$('gear').addEventListener('click',fill);el.view.addEventListener('pointerup',()=>setTimeout(fill,300));
/* сохранить и скачать настройки; свернуть окно */
const out=document.createElement('textarea');out.rows=4;out.readOnly=true;out.style.cssText='display:none;width:100%;user-select:text;-webkit-user-select:text';
const btn=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;return b};
box.append(btn('Завантажити налаштування',()=>{store.set();const j=JSON.stringify(cfg);out.value=j;out.style.display='block';out.select();try{navigator.clipboard.writeText(j).catch(()=>{})}catch(e){}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([j],{type:'application/json'}));a.download='neon-settings.json';a.click()}catch(e){}}),out);

const st=document.createElement('style');st.textContent='#hb{display:none;position:absolute;z-index:4;border:2px dashed #7fff00;touch-action:none}';document.head.append(st);
/* спидометр: тянуть за зелёную рамку в режиме настройки */
const cl100=(v,a,b)=>Math.max(a,Math.min(b,v)).toFixed(1);
const hb=document.createElement('div');hb.id='hb';$('game').append(hb);let grab=null;
hb.onpointerdown=e=>{hb.setPointerCapture(e.pointerId);grab=[e.clientX-hb.offsetLeft-hb.offsetWidth/2,e.clientY-hb.offsetTop]};
hb.onpointermove=e=>{if(!grab)return;(cfg.hp||(cfg.hp={}))[spKey(vk())]={x:+cl100((e.clientX-grab[0])/innerWidth*100,8,92),y:+cl100((e.clientY-grab[1])/innerHeight*100,0,90)}};
hb.onpointerup=hb.onpointercancel=()=>{grab=null;store.set()};
(function f(){requestAnimationFrame(f);const r=editing()&&S3&&S3.hr;hb.style.display=r?'block':'none';if(r)['left','top','width','height'].forEach((k,i)=>hb.style[k]=r[i]+'px')})();

['ao','ao2'].forEach(i=>$(i).parentNode.style.display='none');
$('hue').style.cssText='-webkit-appearance:none;height:14px;border-radius:7px;background:linear-gradient(90deg,'+[0,60,120,180,240,300,360].map(h=>`hsl(${h},100%,60%)`)+')';
const vis=document.createElement('label');vis.innerHTML='Приціл: видимість<input type="range" min="0" max="5">';extra.prepend(vis);
vis.lastChild.oninput=e=>{cfg.vis=LockOn.boost=+e.target.value;store.set()};
extra.append(btn('Приціл у центр',()=>{Object.assign(V(),{ax:0,ay:50,up:8});store.set();fill()}));
$('gear').addEventListener('click',()=>vis.lastChild.value=cfg.vis||0);

/* модели транспорта: грузятся здесь, в меню, и запоминаются (TrebEdit не читает их из папки) */
const VM={},VN_={blue:'MotoDeva',violet:'MotoDiva'};
const mmsg=document.createElement('div');mmsg.style.cssText='text-align:center;color:#ff8ad8';$('chars').querySelector('.row').after(mmsg);
/* любое касание — будим звук игры (iframe сам касаний не получает: кнопки и дорога лежат поверх) */
addEventListener('pointerdown',()=>{if(R)try{$('engine').contentWindow.postMessage({k:'snd'},'*')}catch(e){}},true);
/* кнопка звука на экране игры: стиль голо-кнопок (неон), красная когда звук выключен */
{const b=document.createElement('button');b.id='sb';b.className='hud';b.textContent='🔊';b.style.cssText='right:10px;top:66px;width:46px;padding:0;transition:.15s';$('game').append(b);let mu=null;
 b.onpointerdown=e=>{e.stopPropagation()};
 b.onclick=()=>{try{$('engine').contentWindow.postMessage({k:'mt'},'*')}catch(x){}};
 addEventListener('message',e=>{const d=e.data;if(!d||d.k!=='s'||e.source!==$('engine').contentWindow||d.mu===mu)return;mu=d.mu;
  b.textContent=mu?'🔇':'🔊';b.style.borderColor=mu?'#f4d':'#0ef';b.style.boxShadow=mu?'0 0 12px #f4d':'0 0 12px #0ef';b.style.opacity=mu?.8:1})}

/* кнопка щільності міста в головному меню (за замовчуванням — рідке) */
{const b=document.createElement('button');b.className='b';const show=()=>{const v=localStorage.getItem('ht_city');b.textContent=v==='off'?'🚫 Без міста':v==='dense'?'🏙 Місто: щільне':'🏘 Місто: рідке';b.classList.toggle('sel',v==='dense'||v==='off')};
 b.onclick=()=>{const v=localStorage.getItem('ht_city');localStorage.setItem('ht_city',v==='dense'?'off':v==='off'?'sparse':'dense');show()};show();$('main').append(b)}

/* на вертикальних і низьких екранах голо-панель стає за стандартом і не накриває кнопки */
const spKey=k=>k+(port()?'p':'l');
function tune(){const o={};for(const k of[1,3]){const u={...((cfg.v||{})[k]||{})};delete u.hx;delete u.hy;const p=(cfg.hp||{})[spKey(k)];if(p){u.hx=p.x;u.hy=p.y}o[k]=u}return o}
const relay=()=>{drag=null;G.input={};for(const b of BTN){el[b[0]].classList.remove('d');place(b[0])}};
addEventListener('resize',relay);addEventListener('orientationchange',()=>setTimeout(relay,300));relay();

/* ===== вікно налаштувань: перетягується за шапку, прокрутка колесиком праворуч, замість повзунків — кнопки − + ===== */
{const ed=$('edit'),box=ed.querySelector('.in');
const st=document.createElement('style');st.textContent=`
.edit #edit{display:flex!important}
#edit{z-index:8!important;flex-direction:column;transform:none;left:max(3%,calc(100% - 420px));top:8%;width:min(94%,350px);height:80%;background:#08041eee!important}
#edit.mini{height:auto}#edit.mini #eb{display:none}
#hex{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#ehd{position:relative;flex:none;display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid #0ef8;touch-action:none;background:#0a1650}
#ehd b{flex:1;font:800 14px system-ui;color:#7ff6ff}
#ehd button,#edit .in button{font:700 13px system-ui;color:#eff;background:#0a2050;border:1px solid #0ef;border-radius:10px;padding:8px 12px}
#eb{position:relative;flex:1;min-height:0;display:flex}
#edit .in{flex:1;min-width:0;display:flex!important;flex-direction:column;gap:8px;overflow-y:auto;touch-action:pan-y;padding:10px;scrollbar-width:none}
#edit .in>*{flex:none}
#edit label{display:flex;flex-direction:column;gap:4px!important;font-size:13px}
#edit input[type=range]{display:none!important}
#wheel{flex:none;width:38px;margin:4px;border-radius:19px;border:2px solid #0ef;box-shadow:0 0 10px #0ef8,inset 0 0 10px #000;touch-action:none;position:relative;
 background:repeating-linear-gradient(180deg,#123a78 0 6px,#061333 6px 12px)}
#wheel:before,#wheel:after{position:absolute;left:0;right:0;text-align:center;color:#7ff6ff;font:14px system-ui;content:'▲';top:6px}#wheel:after{content:'▼';top:auto;bottom:6px}
.stp{display:flex;align-items:center;gap:6px}.stp button{flex:none;width:46px;height:38px;font-size:22px!important;padding:0!important}
.stp .tr{position:relative;flex:1;height:18px;border:1px solid #0ef8;border-radius:9px;overflow:hidden;background:#0a0530}
.stp .tr i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#0ef,#b3f)}
.stp .tr span{position:absolute;inset:0;text-align:center;font:700 12px/16px system-ui;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000}`;
document.head.append(st);
const mk=(tag,id,t)=>{const e=document.createElement(tag);if(id)e.id=id;if(t)e.textContent=t;return e};
const hd=mk('div','ehd'),body=mk('div','eb'),wheel=mk('div','wheel'),fold=mk('button','',' ▁ '),ok=mk('button','','✓ Готово');
hd.append(mk('b','','✥ Налаштування'),fold,ok);box.before(hd,body);body.append(box,wheel);
box.querySelector('b').textContent='Тягніть кнопки, спідометр і місце пальцем';
fold.onclick=()=>ed.classList.toggle('mini');ok.onclick=()=>$('done').click();$('done').style.display='none';
/* перетягування вікна за шапку */
const put=p=>{const g=$('game');ed.style.left=Math.max(0,Math.min(g.clientWidth-ed.offsetWidth,p.x*g.clientWidth))+'px';ed.style.top=Math.max(0,Math.min(g.clientHeight-hd.offsetHeight-4,p.y*g.clientHeight))+'px'};
let mv=null;
hd.onpointerdown=e=>{if(e.target.tagName==='BUTTON')return;hd.setPointerCapture(e.pointerId);mv=[e.clientX-ed.offsetLeft,e.clientY-ed.offsetTop]};
hd.onpointermove=e=>{if(!mv)return;cfg.edp={x:(e.clientX-mv[0])/innerWidth,y:(e.clientY-mv[1])/innerHeight};put(cfg.edp)};
hd.onpointerup=hd.onpointercancel=()=>{mv=null;store.set()};
$('gear').addEventListener('click',()=>setTimeout(()=>{if(cfg.edp&&editing())put(cfg.edp)},0));
/* колесико */
let wy=null,off=0;
wheel.onpointerdown=e=>{wheel.setPointerCapture(e.pointerId);wy=e.clientY};
wheel.onpointermove=e=>{if(wy===null)return;const d=e.clientY-wy;wy=e.clientY;box.scrollTop+=d*2.2;off+=d;wheel.style.backgroundPositionY=off+'px'};
wheel.onpointerup=wheel.onpointercancel=()=>wy=null;
/* спідометр: розмір і повернення на місце */
const sp=mk('div');sp.append(mk('div','','Розмір спідометра'));const row=mk('div');row.className='stp';
for(const[t,d]of[['−',-1],['+',1]]){const b=mk('button','',t);b.onclick=()=>post({k:'hsz',d});row.append(b)}
const home=mk('button','','Спідометр на місце');home.style.flex='1';home.style.setProperty('font-size','13px','important');home.onclick=()=>{if(cfg.hp)delete cfg.hp[spKey(vk())];store.set()};row.append(home);sp.append(row);
box.querySelector('b').after(sp);
/* замість повзунків */
const list=[];
box.querySelectorAll('input[type=range]').forEach(inp=>{const w=mk('div');w.className='stp';const minus=mk('button','','−'),plus=mk('button','','+'),tr=mk('div'),fill=mk('i'),num=mk('span');tr.className='tr';tr.append(fill,num);w.append(minus,tr,plus);inp.before(w);
 minus.type=plus.type='button';const label=inp.closest('label');if(label)label.addEventListener('click',e=>{if(!e.target.closest('button'))e.preventDefault()});
 const unit=+inp.step||1,step=Math.max(unit,Math.round((inp.max-inp.min)/25/unit)*unit);
 if(inp.id==='hue'){fill.style.display='none'}
 const show=()=>{const v=+inp.value,p=(v-inp.min)/(inp.max-inp.min)*100;fill.style.width=p+'%';num.textContent=Math.round(v*10)/10;if(inp.id==='hue')tr.style.background=`hsl(${v},100%,50%)`};
 for(const[b,d]of[[minus,-1],[plus,1]]){let t=0,rep=false;const go=()=>{inp.value=+(+inp.value+d*step).toFixed(2);inp.dispatchEvent(new Event('input',{bubbles:true}));show()},stop=()=>{clearTimeout(t);clearInterval(t)};
  b.onpointerdown=()=>{rep=false;stop();t=setTimeout(()=>{rep=true;t=setInterval(go,90)},450)};b.onpointerup=b.onpointercancel=b.onpointerleave=stop;
  b.onclick=e=>{e.preventDefault();if(!rep)go();rep=false};b.oncontextmenu=e=>e.preventDefault()}
 list.push(show)});
setInterval(()=>{if(editing())list.forEach(f=>f())},200);
}
/* ===== місце й коло — у стилі гри, переставляється в режимі налаштувань ===== */
{const st=document.createElement('style');st.textContent=`#rpill{position:absolute;left:66px;top:10px;z-index:7;display:none;align-items:center;gap:10px;padding:5px 16px;pointer-events:none;touch-action:none;white-space:nowrap;
 background:linear-gradient(110deg,#0a1650e6,#2a0a50e6);clip-path:polygon(12px 0,100% 0,100% 55%,calc(100% - 14px) 100%,0 100%,0 45%);box-shadow:inset 0 0 0 2px #0ef,inset 0 0 12px #0ef8;font:italic 800 14px "Exo 2",system-ui;color:#eff;text-shadow:0 0 8px #0ef}
#rpill b{font-size:24px;color:#7fff00}#rpill small{display:block;font-size:9px;letter-spacing:2px;color:#9fdfee}.edit #rpill{pointer-events:auto;outline:2px dashed #7fff00}
#ping{position:absolute;left:30%;bottom:1px;z-index:6;pointer-events:none;font:700 10px system-ui;color:#9fdfee;text-shadow:0 0 3px #000,0 0 3px #000}`;document.head.append(st);
const p=document.createElement('div');p.id='rpill';const ping=document.createElement('div');ping.id='ping';$('game').append(p,ping);
const put=()=>{const s=cfg.pill;if(s){p.style.left=s.x+'%';p.style.top=s.y+'%'}};put();
let g=null,last='';
p.onpointerdown=e=>{if(!editing())return;p.setPointerCapture(e.pointerId);g=[e.clientX-p.offsetLeft,e.clientY-p.offsetTop]};
p.onpointermove=e=>{if(!g)return;cfg.pill={x:Math.max(0,Math.min(75,(e.clientX-g[0])/innerWidth*100)),y:Math.max(0,Math.min(92,(e.clientY-g[1])/innerHeight*100))};put()};
p.onpointerup=p.onpointercancel=()=>{g=null;store.set()};
addEventListener('message',e=>{const d=e.data;if(e.source!==$('engine').contentWindow||!d||d.k!=='s'||d.race===last)return;last=d.race;
 const m=/(\d+)\/(\d+) місце · коло (\d+)\/(\d+)/.exec(d.race||'');p.style.display=m?'flex':'none';
 if(m)p.innerHTML=`<div><small>МІСЦЕ</small><b>${+m[1]}</b>/${+m[2]}</div><div><small>КОЛО</small><b>${+m[3]}</b>/${+m[4]}</div>`});
$('back').addEventListener('click',()=>{if(!$('game').classList.contains('on')){last='';p.style.display='none'}});
/* пінг до ігрового сервера */
const url=SERVER.replace(/^ws/,'http').replace(/\/ws$/,'/');
const measure=async()=>{if(!$('game').classList.contains('on')||document.hidden)return;const t=performance.now();
 try{await fetch(url+'?t='+Date.now(),{mode:'no-cors',cache:'no-store'});ping.textContent='пінг '+Math.round(performance.now()-t)+' мс'}catch(e){ping.textContent='пінг: немає звʼязку'}};
setInterval(measure,4000);}
