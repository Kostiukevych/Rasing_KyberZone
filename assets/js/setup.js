/* налаштування кнопок прямо в грі (ті самі види й огляд, що в гонці) + кольоровий повзунок прицілу */
(()=>{const g=$('game');
const st=document.createElement('style');st.textContent=`#edit input#hue[type=range]{display:block!important;-webkit-appearance:none;appearance:none;width:100%;height:18px;border-radius:9px;touch-action:none;background:linear-gradient(90deg,${[0,60,120,180,240,300,359].map(h=>`hsl(${h},100%,60%)`)})!important}
#hue::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;border-radius:50%;border:4px solid #fff;background:var(--hc);box-shadow:0 0 10px var(--hc)}
#sbar{display:none;position:absolute;left:0;right:0;top:96px;z-index:60;justify-content:center;gap:10px;pointer-events:none}.edit #sbar{display:flex}
#sbar button{pointer-events:auto;flex:none;height:44px;min-width:92px;margin:0;padding:0 10px;font:700 14px system-ui;white-space:nowrap;color:#eff;background:#0a2050;border:2px solid #0ef;border-radius:12px;box-shadow:0 0 10px #0ef8}`;document.head.append(st);
const hue=$('hue'),paint=()=>hue.style.setProperty('--hc',`hsl(${hue.value},100%,65%)`);
hue.addEventListener('input',paint);document.addEventListener('pointerdown',paint);paint();
const s=hue.closest('label')&&hue.closest('label').querySelector('.stp');if(s)s.style.display='none';

const v=document.createElement('button');v.textContent='👁 Вид';
v.onclick=()=>post({k:'view'});const bar=document.createElement('div');bar.id='sbar';bar.append(v);g.append(bar);
for(const[i,t,d]of[['spm','Спідометр −',-1],['spp','Спідометр +',1]]){const x=document.createElement('button');x.id=i;x.textContent=t;x.onclick=()=>post({k:'hsz',d});bar.append(x)}

let preview=false;
const old=$('layout').onclick;$('layout').onclick=()=>{old();preview=true;G.input={};startPlay();$('engine').src+='&setup';$('edit').classList.add('mini')};
const stop=()=>{if(!preview)return;preview=false;$('engine').src='about:blank';R=null;G.input={};$('edit').classList.remove('mini')};
['done','back'].forEach(i=>$(i).addEventListener('click',()=>{if(!editing())stop()}));
addEventListener('message',e=>{if(preview&&e.data&&e.data.k==='nomodel'&&e.source===$('engine').contentWindow&&VM[G.hero])post({k:'model',buf:VM[G.hero],name:VN_[G.hero]+'.glb',slot:0})});
const b=document.createElement('button');b.className='b';b.textContent='🛠 Кнопки та спідометр';b.onclick=()=>$('layout').onclick();$('main').append(b);
})();
