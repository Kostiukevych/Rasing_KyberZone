(()=>{
/* ===== МОДУЛЬ ЗАХВАТА ЦЕЛИ (копируй в свою игру) =====
   targets: [{id, x, y, size, visible, battery (0..100), name, holo (Image),
               items: [{type:'oil'|'rocket'|'charge'|'shield'|'laser'|'energy', age: сколько секунд назад подобран}]}] — координаты на экране в CSS-пикселях */
const HOLO = new Image(); HOLO.src = 'assets/images/holo.png';
const ICONS = {};
for (const [k,v] of Object.entries({oil:'assets/images/oil.png',rocket:'assets/images/rocket.png',charge:'assets/images/charge.png',shield:'assets/images/shield.png',laser:'assets/images/laser.png',energy:'assets/images/energy.png'})){ ICONS[k]=new Image(); ICONS[k].src=v; }
const LockOn = {
  R: 48,            // радиус прицела (зона захвата)
  NEAR: 26,         // ≈0.5 см за краем прицела
  TIME: 0.5,        // секунд удерживать
  BREAK: 85,        // ушёл от центра дальше — захват сорван
  DODGE: 350,       // рывок быстрее (пикс/сек) — тоже срыв
  lost: 0, prev: null,
  id: null, progress: 0, lockedId: null, t: 0,

  update(dt, cx, cy, targets){
    /* автозахват: найближчий бот попереду; тримаємо, доки не обженеш або не з'явиться ближчий */
    this.t += dt;
    const vis = targets.filter(o => o.visible);
    const near = vis.slice().sort((a,b)=>a.dist-b.dist)[0];
    let cur = vis.find(o => o.id === this.lockedId);
    if (cur) this.lost = 0; else if (this.lockedId !== null) this.lost += dt;
    if (near && (this.lockedId === null || this.lost > 0.6 || (cur && near.dist < cur.dist*0.85))){
      cur = near; this.lockedId = this.id = near.id; this.lost = 0; navigator.vibrate?.(40);
    }
    if (!cur && this.lost > 0.6){ this.lockedId = null; this.lost = 0; }
    this.progress = cur ? 1 : 0;
    this.state = cur ? 'lock' : 'idle';
    this.target = cur || null;
  },

  _manual(dt, cx, cy, targets){
    this.t += dt;
    const dist = o => Math.hypot(o.x-cx, o.y-cy);
    const vis = targets.filter(o => o.visible);
    let locked = vis.find(o => o.id === this.lockedId);
    this.lost = Math.max(0, this.lost - dt);
    if (this.lockedId !== null){
      const p = this.prev;
      const speed = locked && p && dt > 0 ? Math.hypot(locked.x-p.x, locked.y-p.y)/dt : 0;
      if (!locked || dist(locked) - locked.size*0.3 > this.BREAK || speed > this.DODGE){
        locked = null; this.lockedId = null; this.progress = 0; this.lost = 0.8;
      }
    }
    const best = locked || vis.sort((a,b)=>dist(a)-dist(b))[0];
    const d = best ? dist(best) : Infinity;
    const edge = d - (best ? best.size*0.3 : 0);   // учитываем размер противника
    const inside = edge <= this.R, near = edge <= this.R + this.NEAR;
    if (!locked){
      if (best && inside && !this.lost){
        if (this.id !== best.id){ this.id = best.id; this.progress = 0; }
        this.progress += dt / this.TIME;
        if (this.progress >= 1){ this.lockedId = best.id; navigator.vibrate?.(60); }
      } else this.progress = Math.max(0, this.progress - dt*3);
    } else this.progress = 1;
    this.prev = this.lockedId !== null && best ? {x:best.x, y:best.y} : null;
    this.state = this.lockedId !== null ? 'lock' : inside ? 'aim' : near ? 'near' : 'idle';
    this.target = this.state === 'idle' ? null : best;
  },

  cache: {},
  // кольца рисуются один раз (со свечением), потом только вращаются — не лагает
  rings(col){
    if (this.cache[col]) return this.cache[col];
    const R=this.R, S=Math.ceil(R*3.2);
    const make = paint => {
      const c=document.createElement('canvas'); c.width=c.height=S*2;
      const g=c.getContext('2d'); g.scale(2,2); g.translate(S/2,S/2);
      g.strokeStyle=g.shadowColor=col; g.shadowBlur=8; paint(g); return c;
    };
    const arc=(g,r,a,b,w,al=1)=>{ g.globalAlpha=al; g.lineWidth=w; g.beginPath(); g.arc(0,0,r,a,b); g.stroke(); };
    return this.cache[col] = { S, layers: [
      [0.25, make(g=>{ for(const [a,b] of [[0,1.3],[1.45,2.5],[2.7,4.4],[4.6,6.1]]) arc(g,R*1.34,a,b,R*0.16,0.22); })],
      [-0.6, make(g=>{ arc(g,R*1.18,-2.6,-0.3,R*0.13,0.85); arc(g,R*1.18,0.4,2.4,R*0.13,0.85);
                       arc(g,R*1.18,2.7,3.4,1.5,0.7); })],
      [1.0,  make(g=>{ arc(g,R*0.96,-2,0.7,2.5,0.8); arc(g,R*0.96,1.1,3.9,2.5,0.8); arc(g,R*0.87,0,6.283,0.7,0.5); })],
      [-0.35,make(g=>{ for(let i=0;i<60;i++){ const a=i*Math.PI/30, c=Math.cos(a), n=Math.sin(a);
                       g.globalAlpha=0.65; g.lineWidth=0.8; g.beginPath();
                       g.moveTo(c*R*0.66,n*R*0.66); g.lineTo(c*R*0.8,n*R*0.8); g.stroke(); } })]
    ]};
  },

  open: 0,
  comb: null,
  hexPath(g,x,y,r){ g.beginPath(); for(let i=0;i<6;i++){ const a=i*Math.PI/3-Math.PI/2; g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r); } g.closePath(); },
  frame(g,x,y,w,h,c){ g.beginPath(); g.moveTo(x+c,y); g.lineTo(x+w-c,y); g.lineTo(x+w,y+c); g.lineTo(x+w,y+h-c);
    g.lineTo(x+w-c,y+h); g.lineTo(x+c,y+h); g.lineTo(x,y+h-c); g.lineTo(x,y+c); g.closePath(); },
  // соты фона рисуются один раз
  honey(){
    if (this.comb) return this.comb;
    const c=document.createElement('canvas'); c.width=200; c.height=260;
    const g=c.getContext('2d'); g.strokeStyle='rgba(77,240,255,0.11)';
    for(let row=0,y=0;y<270;row++,y+=13.5) for(let x=row%2*7.8;x<210;x+=15.6){ this.hexPath(g,x,y,9); g.stroke(); }
    return this.comb=c;
  },
  panel(g, cx, cy, o){
    if (localStorage.getItem('ht_info') === 'off') return;
    const k=this.open, R=this.R, W=190, items=(o.items||[]).filter(i=>i.age<35).slice(0,6);
    const H=92+Math.ceil(items.length/3)*70, sw=g.canvas.clientWidth, gap=R*1.5+14;
    let x, y=Math.max(4, cy-H+30);
    if (cx+gap+W < sw) x=cx+gap;
    else if (cx-gap-W > 0) x=cx-gap-W;
    else { x=Math.max(4, Math.min(sw-W-4, cx-W/2)); y=Math.max(4, cy-gap-H); }  // узкий экран — над прицелом
    const bat=Math.max(0, Math.min(100, Math.round(o.battery ?? 0)));
    const col=bat>50 ? '#4dffb0' : bat>20 ? '#ffd23c' : '#ff3b4a';
    g.save(); g.globalAlpha=k;
    g.translate(x+W/2,y+H/2); g.scale(1,k); g.translate(-x-W/2,-y-H/2);   // раскрытие
    this.frame(g,x,y,W,H,14); g.fillStyle='rgba(40,160,255,0.28)'; g.fill();
    g.shadowColor='rgba(0,20,60,0.95)'; g.shadowBlur=4;   // щоб текст читався на прозорому фоні
    g.save(); g.clip(); g.drawImage(this.honey(),x,y);
    g.fillStyle='rgba(77,240,255,0.1)'; g.fillRect(x, y+(this.t*45)%H, W, 2); g.restore();
    g.strokeStyle='rgba(77,240,255,0.55)'; g.lineWidth=1; this.frame(g,x,y,W,H,14); g.stroke();
    // яркие уголки и акцент сверху
    g.strokeStyle='#4df0ff'; g.lineWidth=2.5; g.beginPath();
    g.moveTo(x,y+30); g.lineTo(x,y+14); g.lineTo(x+14,y); g.lineTo(x+34,y);
    g.moveTo(x+W,y+H-30); g.lineTo(x+W,y+H-14); g.lineTo(x+W-14,y+H); g.lineTo(x+W-34,y+H);
    g.moveTo(x+W/2-24,y); g.lineTo(x+W/2+24,y); g.stroke();
    // портрет в шестиграннике
    g.lineWidth=1.5; this.hexPath(g,x+38,y+46,37); g.fillStyle='rgba(77,240,255,0.08)'; g.fill(); g.stroke();
    const img=o.holo||HOLO;
    if (img.complete && img.naturalWidth){
      const f=Math.min(44/img.naturalWidth, 62/img.naturalHeight), w=img.naturalWidth*f, h=img.naturalHeight*f;
      g.drawImage(img, x+38-w/2, y+46-h/2, w, h);
    }
    const tx=x+84;
    g.textAlign='left'; g.fillStyle='#e6fdff'; g.font='700 14px system-ui';
    g.fillText(o.name || 'Противник', tx, y+25, W-92);
    g.fillStyle='rgba(77,240,255,0.5)'; g.fillRect(tx,y+33,W-94,1);
    g.fillStyle='#9fdfee'; g.font='600 10px system-ui'; g.fillText('Батарея', tx, y+53);
    g.textAlign='right'; g.fillStyle=col; g.font='700 18px system-ui'; g.fillText(o.dist!=null?o.dist+' м':bat+'%', x+W-10, y+55);
    for(let i=0;i<10;i++){ g.globalAlpha=k*(i<Math.ceil(bat/10)?1:0.16); this.hexPath(g,tx+5+i*9.6,y+69+(i%2)*5,5.4); g.fill(); }
    // предметы: шкала времени идёт по краю шестигранника
    items.forEach((it,n)=>{
      const mx=x+35+(n%3)*60, my=y+116+Math.floor(n/3)*70, left=Math.ceil(35-it.age), c=left>10?'#4df0ff':'#ff8a3d';
      g.globalAlpha=k*0.25; g.strokeStyle=c; g.lineWidth=2; this.hexPath(g,mx,my,23); g.stroke();
      g.globalAlpha=k; g.setLineDash([138*left/35, 138]); g.stroke(); g.setLineDash([]);
      const ic=ICONS[it.type];
      if (ic && ic.complete && ic.naturalWidth){
        const f=36/Math.max(ic.naturalWidth, ic.naturalHeight), w=ic.naturalWidth*f, h=ic.naturalHeight*f;
        g.drawImage(ic, mx-w/2, my-h/2, w, h);
      }
      g.textAlign='center'; g.fillStyle=c; g.font='700 10px system-ui'; g.fillText('ещё '+left+' с', mx, my+34);
      g.fillStyle='#8fb8cc'; g.font='500 9px system-ui'; g.fillText(Math.floor(it.age)+' с назад', mx, my+44);
    });
    g.restore();
  },

  draw(g, cx, cy){
    const R=this.R, t=this.t, o=this.target;
    const col = this.state==='lock' ? '#ff2233' : this.state==='aim' ? '#ffe45c' : (this.color||'#4df0ff');
    const k = this.state==='lock' ? 0.3 : 0.65;   // прозрачность
    const fast = this.state==='aim' ? 2.5 : 1;
    const hex=(x,y,r,rot)=>{ g.beginPath(); for(let i=0;i<6;i++){ const a=rot+i*Math.PI/3; g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r); } g.closePath(); g.stroke(); };
    g.save();
    g.strokeStyle=g.fillStyle=col;
    const {S,layers}=this.rings(col);
    g.globalAlpha=k;
    for(let n=0;n<=(this.boost||0);n++) for(const [speed,img] of layers){
      g.save(); g.translate(cx,cy); g.rotate(t*speed*fast); g.drawImage(img,-S/2,-S/2,S,S); g.restore();
    }
    // шестиугольники плывут от внешнего круга к внутреннему
    g.lineWidth=1;
    for(let k=0;k<3;k++){
      const f=(t*0.7*fast+k/3)%1, r=R*(1.3-0.85*f);
      g.globalAlpha=k*0.6*Math.sin(f*Math.PI);
      for(let i=0;i<6;i++){ const a=i*Math.PI/3+k*0.35; hex(cx+Math.cos(a)*r, cy+Math.sin(a)*r, 6-3*f, a); }
    }
    // перекрестие и стрелка в центре
    g.globalAlpha=k*0.9; g.lineWidth=1.2+(this.boost||0)*0.4; g.beginPath();
    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){ g.moveTo(cx+x*R*0.22,cy+y*R*0.22); g.lineTo(cx+x*R*0.6,cy+y*R*0.6); }
    g.stroke();
    g.beginPath(); g.moveTo(cx,cy-4); g.lineTo(cx+3,cy+3); g.lineTo(cx-3,cy+3); g.fill();
    if (o){
      // треугольник от прицела, острие на противнике
      const a=Math.atan2(o.y-cy,o.x-cx), d=Math.hypot(o.x-cx,o.y-cy);
      if (d>8){
        const from=Math.min(R*1.5, d*0.4), w=Math.min(4.5, d*0.12);
        const bx=cx+Math.cos(a)*from, by=cy+Math.sin(a)*from;
        const nx=-Math.sin(a)*w, ny=Math.cos(a)*w;
        g.beginPath(); g.moveTo(bx+nx,by+ny); g.lineTo(o.x,o.y); g.lineTo(bx-nx,by-ny); g.closePath();
        g.globalAlpha=0.1; g.fill();
        g.globalAlpha=0.5; g.lineWidth=1.5; g.stroke();
      }
      if (this.state!=='near'){ g.globalAlpha=k*0.9; g.lineWidth=2.5; g.beginPath();
        g.arc(cx,cy,R*1.5,-1.571,-1.571+6.283*this.progress); g.stroke(); }
      // уголки-рамка на противнике
      const s=o.size*0.5+(this.state==='lock'?0:(1-this.progress)*14);
      g.globalAlpha=k*0.85; g.lineWidth=2;
      for(const [x,y] of [[1,1],[1,-1],[-1,1],[-1,-1]]){ g.beginPath();
        g.moveTo(o.x+x*s,o.y+y*(s-9)); g.lineTo(o.x+x*s,o.y+y*(s-4)); g.lineTo(o.x+x*(s-4),o.y+y*s);
        g.lineTo(o.x+x*(s-9),o.y+y*s); g.stroke(); }
    }
    this.open = this.state==='lock' ? Math.min(1, this.open+0.08) : 0;
    if (this.open && o) this.panel(g, cx, cy, o);
    const txt={aim:Math.floor(this.progress*100)+'%',lock:'ЗАХВАТ'}[this.state];
    if (this.lost){ g.globalAlpha=this.lost; g.fillStyle='#ff8a3d'; g.font='600 12px system-ui'; g.textAlign='center'; g.fillText('СРЫВ',cx,cy+R*1.5+15); }
    else if (txt){ g.globalAlpha=k*0.75; g.font='600 11px system-ui'; g.textAlign='center'; g.fillText(txt,cx,cy+R*1.5+15); }
    g.restore();
  }
};

window.LockOn=LockOn;
})();
