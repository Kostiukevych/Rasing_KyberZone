/* Онлайн-гонка: связь движка (iframe) и сервера.
   - мои координаты на трассе уходят сопернику (из сообщения движка k:'s' → поле net)
   - позиция соперника возвращается в движок как «бот», которым управляет сеть (поле rem в k:'in')
   - попадания по сопернику / по мне, синхронный старт после загрузки у обоих */
(()=>{
const RN=window.RaceNet={
  net:null,on:false,human:null,last:null,
  rdy:false,remoteRdy:false,gateFn:null,gateTimer:0,

  /* вызывается лобби перед стартом: net — клиент, other — данные соперника или null (только боты) */
  begin(net,other){
    this.end();
    this.net=net;this.on=true;this.last=null;this.rdy=false;this.remoteRdy=false;
    this.human=other?{name:(other.name||'Гравець').slice(0,14),hero:other.hero}:null;
  },
  end(){
    clearTimeout(this.gateTimer);this.gateFn=null;
    this.on=false;this.human=null;this.last=null;this.rdy=false;this.remoteRdy=false;
  },
  active(){return this.on&&!!this.human&&G.mode==='online'},
  humans(){return this.active()?[this.human]:[]},

  /* для движка: список «живых» соперников (индекс 0 в списке ботов) */
  rem(){
    const l=this.last;if(!this.active()||!l)return null;
    return[{i:0,s:l.s,side:l.side,vs:l.vs||0,tr:l.tr||0,bat:l.bat==null?1:l.bat,
      same:this.human.hero===G.hero,age:Math.max(0,(performance.now()-l.rx)/1000)}];
  },

  /* я влучив у суперника */
  hit(d){this.net&&this.net.send({type:'relay',payload:{t:'hit',dmg:d.dmg|0}})},

  /* общий старт: ждём, пока соперник тоже загрузится (максимум 12 с) */
  gate(fn){
    if(!this.active()||!this.net||!this.net.isOpen){fn();return}
    this.rdy=true;this.gateFn=fn;
    this.net.send({type:'relay',payload:{t:'rdy'}});
    if(this.remoteRdy){this._go();return}
    post({k:'hold'});   /* ворота закриті: поки чекаємо суперника, ніхто не може поїхати */
    if(typeof R!=='undefined'&&R){R.msg='Очікуємо суперника…';R.msgT=14}
    this.gateTimer=setTimeout(()=>this._go(),12000);
  },
  _go(){
    clearTimeout(this.gateTimer);
    const f=this.gateFn;this.gateFn=null;this.rdy=false;this.remoteRdy=false;
    if(typeof R!=='undefined'&&R&&R.msg==='Очікуємо суперника…')R.msgT=0;
    f&&f();
  },

  /* сообщения от соперника через лобби-канал */
  onMsg(m){
    if(m.t==='hit'){if(this.on)post({k:'nethit',n:0,dmg:Math.max(0,Math.min(60,+m.dmg||0))})}
    else if(m.t==='rdy'){this.remoteRdy=true;if(this.gateFn&&this.rdy)this._go()}
  },
  onState(pid,p){
    if(!this.on||!p||typeof p.s!=='number')return;
    this.last={s:p.s,side:p.side||0,vs:p.vs||0,tr:p.tr||0,bat:p.bat,fin:!!p.fin,rx:performance.now()};
  },
  onLeft(){
    if(!this.active())return;
    this.last=null; /* через ~2.5 с на месте соперника поедет бот */
    if(typeof R!=='undefined'&&R){R.msg=this.human.name+' вийшов з гонки';R.msgT=3}
  }
};

/* мои координаты → сервер */
addEventListener('message',e=>{
  const d=e.data;if(!d||d.k!=='s'||!d.net||!RN.on||!RN.net)return;
  if(e.source!==document.getElementById('engine').contentWindow)return;
  const n=d.net,r=(x,k)=>Math.round(x*k)/k;
  RN.net.sendState({s:r(n.s,100),side:r(n.side,100),vs:r(n.vs,10),tr:r(n.tr,10),bat:r(n.bat,1000),fin:n.fin?1:0});
});
})();
