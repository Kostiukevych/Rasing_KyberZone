/* відгалуження звуку для запису та позначка WebGL-полотна */
(()=>{if(window.__tap)return;const tap=window.__tap=new Map(),C=AudioNode.prototype.connect;
AudioNode.prototype.connect=function(to,...a){const r=C.call(this,to,...a),x=this.context;if(to===x.destination&&x.createMediaStreamDestination){let d=tap.get(x);if(!d)tap.set(x,d=x.createMediaStreamDestination());C.call(this,d)}return r};
const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){if(/webgl/.test(t))this.__gl=1;return g.call(this,t,...a)}})();
