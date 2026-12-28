/* Лобі онлайн: повідомлення друзів ходять через сервер (assets/js/net.js, neon-racing-server). */
(()=>{
const css=document.createElement('style');css.textContent=`#lb,#tut{position:fixed;inset:0;z-index:999;display:none;overflow:auto;padding:16px;background:#050b1cf2;color:#e8fbff;font:16px system-ui;text-align:center}
.xb{margin:6px;padding:12px 18px;border-radius:14px;border:1px solid #3fe7ff;background:linear-gradient(135deg,#0b2a55,#3a1670);color:#fff;font:700 15px system-ui;box-shadow:0 0 12px #3fe7ff88}.xb:disabled{opacity:.4}.xb.sel{box-shadow:0 0 20px 4px #b76bff}
.xr{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}.xr img{width:140px;max-height:170px;object-fit:contain}
#jm,#recb{border:2px solid #3fe7ff!important;border-radius:14px!important;background:linear-gradient(135deg,#0b2a55,#3a1670)!important;color:#fff!important;box-shadow:0 0 14px #3fe7ff99,inset 0 0 10px #b76bff99!important}`;css.textContent+=`#tut h1{color:#7ff6ff;text-shadow:0 0 8px #0ef,0 0 18px #b3f;text-transform:uppercase;letter-spacing:3px;font-size:22px}
.tp{max-width:660px;margin:8px auto;text-align:left!important;align-items:stretch!important;color:#cfffff;text-shadow:0 0 6px #0ef8;letter-spacing:.5px}.tp p{margin:0}.tp b{color:#ff8df5}
.ti{width:52px;height:52px;object-fit:contain;vertical-align:middle;margin-right:10px}.tk{display:inline-block;min-width:34px;margin-right:8px;padding:6px 8px;text-align:center;border:1px solid #0ef;border-radius:10px;background:#0a0530;box-shadow:0 0 8px #0ef8;color:#fff;font-weight:700}
#tut button:disabled{opacity:.35}`;css.textContent+=`#lb{background:#030617}#lb.live{background:transparent}
#lb{isolation:isolate}#lb h2{color:#7ff6ff;text-shadow:0 0 8px #0ef,0 0 18px #b3f;letter-spacing:3px;text-transform:uppercase}
#lb .b{min-width:130px;margin:6px}#lb .bn{min-width:54px;padding:12px}#lb .b.sel{background:#b3f;animation:none;box-shadow:0 0 18px #f4d}#lb .b:disabled{opacity:.4}
#lb .xr>div,#lb .xr>.xb{width:min(44vw,320px);box-sizing:border-box;padding:8px;border:1px solid #0ef;border-radius:14px;background:#0a0530cc;box-shadow:0 0 16px #0ef6}
#lb .xr img{width:100%;height:auto;max-height:46vh;border-radius:10px}#lb .xr>.xb.sel{border-color:#f4d;box-shadow:0 0 22px #f4d}`;document.head.append(css);
const lb=document.createElement('div');lb.id='lb';document.body.append(lb);
/* небо лобі: той самий SpaceSky, що й у грі (game/assets/js/sky.js), широкий кут і обертання камери */
let SK=null,skyTok=0;
const js=src=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{e.remove();no()};document.head.append(e)});
async function sky(){if(SK)return;const tok=++skyTok;SK={};try{
 if(!window.THREE)await js('game/assets/js/lib/three.min.js').catch(()=>js('https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'));
 if(!window.SpaceSky)await js('game/assets/js/sky.js');
 if(tok!==skyTok)return;
 const cv=document.createElement('canvas');cv.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;z-index:998;display:none;pointer-events:none';document.body.append(cv);
 const R=new THREE.WebGLRenderer({canvas:cv}),S=new THREE.Scene(),C=new THREE.PerspectiveCamera(105,1,.1,10),m=SpaceSky.create(THREE,R);S.add(m);m.userData.spin=0;C.rotation.order='YXZ';
 SK={cv,R};lb.classList.add('live');let W=0,H=0;
 (function loop(ms){SK.raf=requestAnimationFrame(loop);const on=lb.style.display==='block';cv.style.display=on?'block':'none';if(!on)return;
  if(W!==innerWidth||H!==innerHeight){W=innerWidth;H=innerHeight;R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.setSize(W,H,false);C.aspect=W/H;C.fov=W>H?90:108;C.updateProjectionMatrix()}
  const t=(ms||0)/1000;m.userData.update(t);C.rotation.y=-t*Math.PI*2/40;C.rotation.x=Math.sin(t*.25)*.35;R.render(S,C)})();
}catch(e){console.error('sky',e);SK=null}}
function stopSky(){skyTok++;lb.classList.remove('live');if(SK&&SK.R){cancelAnimationFrame(SK.raf);SK.R.dispose();SK.R.forceContextLoss();SK.cv.remove()}SK=null}

let net,started,host,room,me,other,bots=0,pickH=null,fails=0,opened=false,roleSet=false,nsText='';
const send=m=>net&&net.send({type:'relay',payload:m}),sync=()=>send({t:'state',from:host,p:me,bots});
const setNS=t=>{nsText=t;const e=$('ns');if(e)e.textContent=t};
const NSH=()=>`<p id="ns" style="margin:4px;font-size:13px;opacity:.85">${nsText}</p>`;
const B=(id,text,off)=>`<button class="b" id="${id}" ${off?'disabled':''}>${text}</button>`;
/* повідомлення лобі від друга (приходять через сервер) */
function lobbyMsg(m){
 if(m.t==='hello'&&host){other=other||{name:'Друг',hero:null,ready:false};sync()}
 else if(m.t==='state'&&m.from!==host){other=m.p;if(!host)bots=m.bots;else bots=Math.min(bots,4)}
 else if(m.t==='go'&&!host){if(!started)race(m.bots);return}
 else if(m.t==='bye'){other=null;if(started&&window.RaceNet)RaceNet.onLeft()}
 else{if((m.t==='hit'||m.t==='rdy')&&window.RaceNet)RaceNet.onMsg(m);return}
 if(!started&&!$('rd'))draw()}
function leave(){send({t:'bye'});net&&net.disconnect();net=null;G.socket=null;window.RaceNet&&RaceNet.end();stopSky();lb.style.display='none';G.mode='solo';G.room=null;go('main')}
/* code=null — швидка гра: сервер сам підбирає кімнату, перший гравець стає творцем */
function open(code,isHost){const auto=!code;room=code||'…';host=!!isHost;roleSet=!auto;G.room=code||null;G.mode='online';me={name:'',hero:null,ready:false};other=null;
 net&&net.disconnect();window.RaceNet&&RaceNet.end();started=false;fails=0;opened=false;nsText='Підключення…';
 net=G.socket=new RacingNetClient(SERVER+(code?'?room='+encodeURIComponent(code):''),{
  onOpen(){opened=true;setNS('● Сервер підключено')},
  onWelcome(m){fails=0;opened=true;setNS('● Сервер підключено');
   if(m.room&&m.room!=='auto'){room=m.room;G.room=room}
   if(!roleSet){roleSet=true;host=m.playersCount===1;net.url=SERVER+'?room='+encodeURIComponent(room);
    if(host)draw();else{send({t:'hello'});choose()}return}
   if(!started&&!$('rd'))draw();
   host?sync():send({t:'hello'})},
  onPlayerJoined(){if(host){other=other||{name:'Друг',hero:null,ready:false};sync()}if(!started&&!$('rd'))draw()},
  onPlayerLeft(){other=null;if(started){window.RaceNet&&RaceNet.onLeft()}else if(!$('rd'))draw()},
  onRelay(m){lobbyMsg(m)},
  onRemoteState(pid,p){window.RaceNet&&RaceNet.onState(pid,p)},
  onClose(){const was=opened;opened=false;if(!was&&++fails>=3)setNS('Кімната заповнена або немає звʼязку з сервером. Пробуємо ще…');else setNS(was?'Звʼязок втрачено, перепідключення…':'Підключення…')}
 });
 net.connect();
 go('main');lb.style.display='block';sky();
 if(!roleSet){lb.innerHTML=`<h2>Швидка гра</h2>${NSH()}<p>Шукаємо кімнату…</p>${B('ex','Вийти')}`;$('ex').onclick=leave}
 else if(host)draw();else{choose()}}
function choose(){lb.innerHTML=`<h2>Обери транспорт</h2>${NSH()}<div class="xr">${['blue','violet'].map(h=>`<button class="xb ${pickH==h?'sel':''}" data-h="${h}"><img src="${IMG[h]}"></button>`).join('')}</div><p><input id="ln" class="xb" maxlength="14" placeholder="Твоє імʼя" value="${me.name.replace(/"/g,'')}"></p>${B('rd','Готовий')}`;
 lb.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{me.name=$('ln').value;pickH=b.dataset.h;choose()});
 $('rd').onclick=()=>{if(!pickH)return alert('Спочатку обери транспорт');me={name:$('ln').value.trim()||'Гравець',hero:pickH,ready:false};sync();
  G.hero=pickH;lb.style.display='none';go('load');setArt(pickH);bar(0,0,0);preload(()=>{me.ready=true;go('main');lb.innerHTML='';lb.style.display='block';sync();draw()})}}
const card=(p,who)=>`<div><b>${who}</b><br>${p&&p.ready?`<img src="${IMG[p.hero]}">`:''}<br>${p?(p.name||'').replace(/</g,''):''}<br>${p?(p.ready?'✅ готовий':'🟢 онлайн, не готовий'):'⚪ очікуємо'}</div>`;
function draw(){const max=other?4:5;bots=Math.min(bots,max);const all=me.ready&&(!other||other.ready);
 lb.innerHTML=`<h2>Кімната ${room}</h2>${NSH()}<div class="xr">${card(me,'Ти')}${card(other,'Друг')}</div><p>Боти: ${host?[0,1,2,3,4,5].slice(0,max+1).map(n=>`<button class="b bn ${n==bots?'sel':''}" data-n="${n}">${n}</button>`).join(''):bots}</p>`+
 (host?B('inv','Запросити друга')+B('ch','Транспорт та імʼя')+B('st','Старт',!all):'<p>Чекаємо, поки творець кімнати натисне «Старт»</p>')+B('ex','Вийти');
 lb.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{bots=+b.dataset.n;sync();draw()});
 $('ex').onclick=leave;
 if(!host)return;$('ch').onclick=choose;$('st').onclick=()=>{send({t:'go',bots});race(bots)};
 $('inv').onclick=async()=>{const url=location.href.split(/[?#]/)[0]+'?room='+room;try{navigator.share?await navigator.share({title:'Neon Race',url}):(await navigator.clipboard.writeText(url),alert('Посилання скопійовано'))}catch(e){}}}
function race(n){stopSky();started=true;lb.style.display='none';const b=$('bots').children[n];b&&b.click();G.mode='online';window.RaceNet&&RaceNet.begin(net,other&&other.ready?other:null);$('nick').value=me.name;$('start').click()}
window.join=code=>open(code,false);
$('create').onclick=()=>open(Math.random().toString(36).slice(2,8).toUpperCase(),true);
const qm=document.createElement('button');qm.className='b';qm.textContent='⚡ Швидка гра онлайн';$('create').after(qm);qm.onclick=()=>open(null,false);

/* Ознайомлення з геймплеєм */
const t=document.createElement('div');t.id='tut';document.body.append(t);
const I=f=>`<img src="assets/images/btn/${f}.webp" style="width:56px;vertical-align:middle"> `;
const P=[['Суть гри',['Перегони на мотоциклах. Мета: фінішувати першим.','Стеж за зарядом батареї: повного вистачає рівно на 2 кола.','Підбирай предмети в голокубах, наїжджаючи на них.']],
['Керування',[I('left')+I('right')+'Поворот ліворуч і праворуч.',I('up')+'<b>ГАЗ</b>: розгін.',I('brake')+'<b>ГАЛЬМО</b>: сповільнення.',I('nitro')+'<b>НІТРО</b>: ривок швидкості.',I('fire')+'<b>ВОГОНЬ</b>: постріл по суперниках.','🕹 Перемикає стрілки на джойстик і назад.']],
['Нижній ряд: предмети',[...[[IMG.rocket,'Ракета','постріл по супернику попереду.'],[IMG.shield,'Щит','захищає від удару.'],[IMG.oil,'Масло','лишає слизьку пляму позаду для переслідувачів.'],[IMG.laser,'Лазер','постріл променем по супернику.'],['assets/images/btn/nitro.webp','NOS','нітро, різкий ривок уперед.']].map(([p,n,d])=>`<img class="ti" src="${p}"><b>${n}</b>: ${d}`),'Кнопка зʼявляється, коли предмет підібрано. Цифра на ній показує запас. Торкнись, щоб застосувати.']],
['Кнопки екрана',['<span class="tk">ВИД</span> вигляд від 1-ї чи 3-ї особи.','<span class="tk">ЗАД</span> тримай, щоб бачити, хто позаду; відпусти, щоб дивитися вперед.','<span class="tk">◀ ▶</span> кнопка біля ЗАД: ліва половина зменшує спідометр, права збільшує.','<span class="tk">🕹</span> стрілки або джойстик.','<span class="tk">⏺</span> запис гонки.']],
['Спідометр',['<svg viewBox="0 -60 1760 1000" style="width:100%;max-width:640px"><image href="game/assets/images/panel.webp" width="1760" height="880"/><line x1="123" y1="53" x2="370" y2="449" stroke="#ff4df0" stroke-width="11"/><polygon points="370,449 327,422 364,399" fill="#ff4df0"/><circle cx="123" cy="53" r="49" fill="#0a0530" stroke="#0ef" stroke-width="6"/><text x="123" y="76" text-anchor="middle" font-size="67" font-weight="700" fill="#fff">1</text><line x1="634" y1="35" x2="792" y2="238" stroke="#ff4df0" stroke-width="11"/><polygon points="792,238 747,215 781,188" fill="#ff4df0"/><circle cx="634" cy="35" r="49" fill="#0a0530" stroke="#0ef" stroke-width="6"/><text x="634" y="58" text-anchor="middle" font-size="67" font-weight="700" fill="#fff">2</text><line x1="1126" y1="35" x2="880" y2="387" stroke="#ff4df0" stroke-width="11"/><polygon points="880,387 888,338 924,363" fill="#ff4df0"/><circle cx="1126" cy="35" r="49" fill="#0a0530" stroke="#0ef" stroke-width="6"/><text x="1126" y="58" text-anchor="middle" font-size="67" font-weight="700" fill="#fff">3</text><line x1="880" y1="854" x2="880" y2="634" stroke="#ff4df0" stroke-width="11"/><polygon points="880,634 902,679 858,679" fill="#ff4df0"/><circle cx="880" cy="854" r="49" fill="#0a0530" stroke="#0ef" stroke-width="6"/><text x="880" y="876" text-anchor="middle" font-size="67" font-weight="700" fill="#fff">4</text><line x1="1637" y1="53" x2="1302" y2="317" stroke="#ff4df0" stroke-width="11"/><polygon points="1302,317 1324,272 1352,306" fill="#ff4df0"/><circle cx="1637" cy="53" r="49" fill="#0a0530" stroke="#0ef" stroke-width="6"/><text x="1637" y="76" text-anchor="middle" font-size="67" font-weight="700" fill="#fff">5</text><line x1="1549" y1="854" x2="1285" y2="607" stroke="#ff4df0" stroke-width="11"/><polygon points="1285,607 1333,622 1303,654" fill="#ff4df0"/><circle cx="1549" cy="854" r="49" fill="#0a0530" stroke="#0ef" stroke-width="6"/><text x="1549" y="876" text-anchor="middle" font-size="67" font-weight="700" fill="#fff">6</text></svg>','<span class="tk">1</span> Швидкість у км/год. Дуга росте, коли тиснеш ГАЗ.','<span class="tk">2</span> Заряд батареї. Повного вистачає на 2 кола.','<span class="tk">3</span> Режим їзди та час.','<span class="tk">4</span> Твій транспорт. Стрілки з боків відкривають карту.','<span class="tk">5</span> Найближчий поворот і відстань до нього: готуйся повертати.','<span class="tk">6</span> Карта траси (стрілка це ти), нижче відстань і час.']],
['Вид траси зверху',['<svg viewBox="0 0 1760 980" style="width:100%;max-width:640px"><image href="game/assets/images/panel.webp" width="1760" height="880"/><circle cx="722" cy="616" r="62" fill="none" stroke="#ff4df0" stroke-width="10"/><line x1="722" y1="970" x2="722" y2="704" stroke="#ff4df0" stroke-width="10"/><polygon points="722,678 694,730 750,730" fill="#ff4df0"/><circle cx="1038" cy="616" r="62" fill="none" stroke="#ff4df0" stroke-width="10"/><line x1="1038" y1="970" x2="1038" y2="704" stroke="#ff4df0" stroke-width="10"/><polygon points="1038,678 1010,730 1066,730" fill="#ff4df0"/></svg>','<span class="tk">1</span> Натисни на стрілку біля транспорту на спідометрі: замість нього зʼявиться карта.','<span class="tk">2</span> Натисни на карту один раз: вигляд траси зміниться на вид зверху.','<span class="tk">3</span> Щоб повернути звичайний вид, зроби ті самі дії.']]];
const tb=document.createElement('button');tb.className='b';tb.textContent='🎓 Ознайомлення з геймплеєм';$('main').append(tb);
const N=(id,x,off)=>`<button class="b" id="${id}" style="min-width:96px;margin:6px" ${off?'disabled':''}>${x}</button>`;
let k=0;function page(){const[h,a]=P[k];t.innerHTML=`<h1>${h}</h1><div class="panel tp">${a.map(x=>'<p>'+x+'</p>').join('')}</div>${N('tp','◀ Назад',!k)}${N('tc','Закрити')}${N('tn','Далі ▶',k==P.length-1)}`;t.scrollTop=0;
 $('tp').onclick=()=>{k--;page()};$('tn').onclick=()=>{k++;page()};$('tc').onclick=()=>t.style.display='none'}
tb.onclick=()=>{k=0;t.style.display='block';page()};
})();
