/* Сетевой клиент Neon Race: WebSocket к Cloudflare-серверу (neon-racing-server).
   Обычный (не модульный) скрипт: подключается через <script src="assets/js/net.js">, даёт window.RacingNetClient. */
(()=>{
class RacingNetClient{
  constructor(url,handlers={},options={}){
    this.url=url;
    this.handlers=handlers;
    this.sendIntervalMs=options.sendIntervalMs??50; /* ~20 раз в секунду */
    this.ws=null;
    this.playerId=null;
    this.room=null;
    this.latency=null;
    this.reconnectTimer=null;
    this.pingTimer=null;
    this.manualClose=false;
    this.attempt=0;
    this.lastStateSent=0;
    this.listening=false;
    /* секрет клиента: после обрыва сервер сразу вернёт нас в то же место, а не будет ждать таймаут */
    const a=new Uint8Array(12);(window.crypto||{getRandomValues:x=>x.forEach((_,i)=>x[i]=Math.random()*256)}).getRandomValues(a);
    this.secret=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');
    this._onOnline=()=>this.reconnectNow();
    this._onVisible=()=>{if(document.visibilityState==='visible')this.reconnectNow()};
  }
  get isOpen(){return !!this.ws&&this.ws.readyState===WebSocket.OPEN}
  _fullUrl(){const u=new URL(this.url);u.searchParams.set('k',this.secret);return u.toString()}
  connect(){
    if(this.ws&&(this.ws.readyState===WebSocket.OPEN||this.ws.readyState===WebSocket.CONNECTING))return;
    clearTimeout(this.reconnectTimer);
    this.manualClose=false;
    this._addListeners();
    let ws;
    try{ws=new WebSocket(this._fullUrl())}catch(e){this._scheduleReconnect();return}
    this.ws=ws;
    ws.onopen=()=>{
      if(this.ws!==ws)return;
      clearInterval(this.pingTimer);
      this.pingTimer=setInterval(()=>this.send({type:'ping',t:Date.now()}),15000);
      this.handlers.onOpen&&this.handlers.onOpen();
    };
    ws.onmessage=ev=>{
      if(this.ws!==ws)return;
      let m;try{m=JSON.parse(ev.data)}catch(e){return}
      const h=this.handlers;
      switch(m.type){
        case'welcome':this.attempt=0;this.playerId=m.playerId;this.room=m.room;h.onWelcome&&h.onWelcome(m);break;
        case'player_joined':h.onPlayerJoined&&h.onPlayerJoined(m);break;
        case'player_left':h.onPlayerLeft&&h.onPlayerLeft(m);break;
        case'state':h.onRemoteState&&h.onRemoteState(m.playerId,m.payload);break;
        case'relay':h.onRelay&&h.onRelay(m.payload,m.playerId);break;
        case'pong':if(m.clientT){this.latency=Date.now()-m.clientT;h.onLatency&&h.onLatency(this.latency)}break;
      }
    };
    ws.onclose=ev=>{
      if(this.ws!==ws)return;
      clearInterval(this.pingTimer);
      this.playerId=null;
      this.handlers.onClose&&this.handlers.onClose(ev);
      if(!this.manualClose)this._scheduleReconnect();
    };
    ws.onerror=()=>{/* ошибку обработает onclose */};
  }
  _scheduleReconnect(){
    clearTimeout(this.reconnectTimer);
    const d=Math.min(1000*2**this.attempt,15000)+Math.random()*500;
    this.attempt++;
    this.reconnectTimer=setTimeout(()=>this.connect(),d);
  }
  reconnectNow(){
    if(this.manualClose||this.isOpen)return;
    if(this.ws&&this.ws.readyState===WebSocket.CONNECTING)return;
    this.attempt=0;this.connect();
  }
  _addListeners(){if(this.listening)return;this.listening=true;addEventListener('online',this._onOnline);document.addEventListener('visibilitychange',this._onVisible)}
  _removeListeners(){if(!this.listening)return;this.listening=false;removeEventListener('online',this._onOnline);document.removeEventListener('visibilitychange',this._onVisible)}
  /* можно вызывать хоть каждый кадр: лишнее отсекается по sendIntervalMs */
  sendState(state){
    const now=performance.now();
    if(now-this.lastStateSent<this.sendIntervalMs)return false;
    if(this.ws&&this.ws.bufferedAmount>65536)return false;
    this.lastStateSent=now;
    return this.send({...state,type:'state',t:Date.now()});
  }
  send(payload){if(!this.isOpen)return false;this.ws.send(JSON.stringify(payload));return true}
  disconnect(){
    this.manualClose=true;
    clearTimeout(this.reconnectTimer);clearInterval(this.pingTimer);
    this._removeListeners();
    if(this.ws){try{this.ws.close(1000,'Client disconnect')}catch(e){}}
  }
  close(){this.disconnect()}
}
window.RacingNetClient=RacingNetClient;
})();
