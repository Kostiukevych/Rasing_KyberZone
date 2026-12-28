/* голо-кнопки: картинки в assets/images/btn/ ; "Розставити кнопки" двигает и их */
(()=>{const U='assets/images/btn/',G=GameUI,g=document.getElementById('game');
const st=document.createElement('style');let css='#game .c.hb{background:center/contain no-repeat transparent!important;border:0!important;box-shadow:none!important;border-radius:0!important;font-size:0!important;width:calc(var(--w)*var(--k))!important;height:calc(var(--w)*var(--k)*var(--r))!important}#game .c.hb.d{filter:brightness(1.6)}';
const M={left:['left',1,1],right:['right',1,1],gas:['up',1,.54],brake:['brake',.94,.69],nitro:['nitro',.94,.69],fire:['fire',1.29,.69]};
for(const id in M){const[n,w,r]=M[id],e=document.getElementById(id);e.classList.add('hb');css+=`#game #${id}.hb{background-image:url(${U+n}.webp)!important;--w:calc(var(--u,80px)*${w});--r:${r}}`}
st.textContent=css+'#joyH{position:absolute;left:calc(8px + var(--u,80px)*.2 + env(safe-area-inset-left,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));width:calc(var(--u,80px)*1.7);aspect-ratio:1/1;display:none;touch-action:none;z-index:5}#joyH img{position:absolute;pointer-events:none}#jm{position:absolute;z-index:6}';document.head.append(st);
const j=document.createElement('div');j.id='joyH';j.innerHTML=`<img src="${U}base.webp" style="left:-11.1%;top:0;width:122.2%;height:100%;max-width:none"><img src="${U}thumb.webp" style="left:25.5%;top:25.5%;width:49%">`;
const m=document.createElement('button');m.id='jm';m.className='hud';m.textContent='🕹';g.append(j,m);const t=j.lastChild;let p=null,on=localStorage.ht_joy==='1';
const q=document.createElement('button');q.className='b';q.style.cssText='display:block;width:100%;margin-top:6px';
const QN={low:'⚡ Низька',mid:'◆ Середня',high:'✨ Висока'},qv=()=>QN[localStorage.getItem('ht_q')]?localStorage.getItem('ht_q'):'mid';
localStorage.setItem('ht_q','mid'); /* при вході завжди середня */
const ql=()=>{q.textContent='Графіка: '+QN[qv()]};
q.onclick=()=>{const v={low:'mid',mid:'high',high:'low'}[qv()];localStorage.setItem('ht_q',v);ql();document.getElementById('engine').contentWindow.postMessage({k:'q',v},'*')};ql();document.getElementById('main').append(q);
const set=x=>{G.input.left=x<-.3;G.input.right=x>.3};
const show=()=>{j.style.display=on?'block':'none';for(const i of['left','right'])document.getElementById(i).style.display=on?'none':''};
m.onclick=()=>{on=!on;localStorage.ht_joy=on?'1':'0';set(0);show();dispatchEvent(new Event('resize'))};show();setTimeout(()=>dispatchEvent(new Event('resize')),0);
const mv=e=>{if(e.pointerId!==p)return;const r=j.getBoundingClientRect(),R=r.width*.2;let x=(e.clientX-r.left-r.width/2)/R,y=(e.clientY-r.top-r.height/2)/R;const d=Math.max(1,Math.hypot(x,y));x/=d;y/=d;t.style.transform=`translate(${x*R}px,${y*R}px)`;set(x)};
j.onpointerdown=e=>{p=e.pointerId;j.setPointerCapture(p);mv(e)};j.onpointermove=mv;j.onpointerup=j.onpointercancel=()=>{p=null;t.style.transform='';set(0)};
})();
