/* Пушки и выстрелы (из твоих 4 файлов) */
const HoloLauncher = (() => {
  // opts: side 1 = справа, -1 = слева; forward -1 = мото едет в -Z, 1 = в +Z
  function create(T, opts = {}) {
    const o = Object.assign({ side:-1, forward:-1, size:0.6, thin:0.65, x:1.1, y:1.1, z:0.9 }, opts);
    const mat = (color, opacity, add) => new T.MeshBasicMaterial({ color, transparent:true, opacity,
      blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite:!add && opacity > 0.7 });
    const white = mat(0xcfe4ff, 0.82), dark = mat(0x0a1e55, 0.72),
          glow = mat(0x1fa8ff, 1, true), hot = mat(0xc8f4ff, 1, true), soft = mat(0x0066ff, 0.28, true);
    const edge = new T.LineBasicMaterial({ color:0x55ccff, transparent:true, opacity:0.8, blending:T.AdditiveBlending });
    const model = new T.Group();
    const X = px => (px - 400)/200, Y = py => (265 - py)/200;   // координаты с картинки

    function add(geo, m, x=0, y=0, z=0, lines) {
      const mesh = new T.Mesh(geo, m); mesh.position.set(x,y,z); model.add(mesh);
      if (lines) mesh.add(new T.LineSegments(new T.EdgesGeometry(geo, 30), edge));
      return mesh;
    }
    const tube = (p1, p2, r, m, py=265, z=0, lines) => add(new T.CylinderGeometry(r/200, r/200, (p2-p1)/200, 32)
      .rotateZ(Math.PI/2), m, X((p1+p2)/2), Y(py), z, lines);
    const ring = (px, r, w, m) => add(new T.TorusGeometry(r/200, w/200, 12, 48).rotateY(Math.PI/2), m, X(px));
    function plate(pts, depth, m, z=0) {
      const s = new T.Shape(pts.map(p => new T.Vector2(X(p[0]), Y(p[1]))));
      const geo = new T.ExtrudeGeometry(s, { depth, bevelThickness:0.025, bevelSize:0.02, bevelSegments:3 });
      return add(geo.translate(0,0,-depth/2), m, 0,0,z, true);
    }

    // ракета в дуле: светящийся нос, корпус, жёлтые полосы, стабилизаторы
    const cone = (px, len, r1, r2, m) => add(new T.CylinderGeometry(r2/200, r1/200, len/200, 32)
      .rotateZ(-Math.PI/2), m, X(px), 0, 0, true);
    cone(98,44,3,26,glow); cone(98,36,1,14,hot);
    const silver = mat(0xaab8cc, 0.9), yellow = mat(0xffc21a, 0.95), metal = mat(0x2a3a66, 0.85);
    tube(120,215,28,silver,265,0,true);
    tube(160,167,30,yellow); tube(176,183,30,yellow);
    for (let i=0; i<4; i++) {
      const fin = add(new T.BoxGeometry(0.2,0.2,0.02), silver, X(188), 0, 0, true);
      fin.rotation.x = i*Math.PI/2; fin.translateY(0.17);
    }
    // передняя обойма и корпус
    add(new T.CylinderGeometry(0.34,0.34,0.5,32,1,true).rotateZ(Math.PI/2), metal, X(245), 0, 0, true);
    ring(195,66,8,metal); ring(197,54,3,glow);
    tube(285,330,70,dark,265,0,true); tube(330,610,54,dark,265,0,true); tube(600,700,66,metal,265,0,true);
    ring(612,68,4,glow); ring(628,68,2,hot); ring(685,66,4,glow);
    tube(700,722,48,dark,265,0,true); ring(724,30,6,glow);
    // белая броня
    plate([[215,215],[250,188],[350,188],[385,215],[365,240],[240,240]], 0.6, white);
    plate([[230,315],[255,292],[370,292],[395,315],[360,345],[250,345]], 0.6, white);
    plate([[440,205],[500,172],[620,172],[660,190],[640,222],[480,222]], 0.5, white);
    plate([[380,318],[400,300],[560,300],[585,285],[640,285],[620,318],[550,335],[420,335]], 0.54, white);
    plate([[340,206],[370,192],[470,192],[455,212],[350,214]], 0.3, metal);
    // прицел и крепления
    plate([[240,188],[248,158],[268,158],[272,172],[290,172],[296,188]], 0.18, metal);
    plate([[320,335],[350,335],[345,372],[325,372]], 0.16, metal);
    // значок ракеты на борту
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const c = cv.getContext('2d');
    c.fillStyle = '#06143a'; c.strokeStyle = '#3fd6ff'; c.lineWidth = 8;
    c.beginPath(); [[40,8],[216,8],[248,64],[216,120],[40,120],[8,64]].forEach(p => c.lineTo(...p));
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#9ff0ff'; c.beginPath();
    [[50,64],[90,44],[160,44],[200,24],[195,54],[215,64],[195,74],[200,104],[160,84],[90,84]].forEach(p => c.lineTo(...p));
    c.fill();
    const badge = new T.MeshBasicMaterial({ map:new T.CanvasTexture(cv), transparent:true });
    for (const s of [-1,1]) {
      const sign = add(new T.PlaneGeometry(0.62,0.31), badge, X(425), Y(265), s*0.3);
      if (s < 0) sign.rotation.y = Math.PI;
      // светящиеся полосы, вентиляция и боковые узлы
      for (const [p1,p2,py] of [[250,300,222],[270,330,328],[490,590,314]]) tube(p1,p2,4,hot,py,s*0.31);
      for (const px of [548,568,588]) add(new T.BoxGeometry(0.035,0.17,0.02), dark, X(px), Y(197), s*0.28).rotation.z = -0.35;
      add(new T.BoxGeometry(0.24,0.18,0.1), metal, X(660), Y(262), s*0.34, true);
      for (const px of [648,660,672]) add(new T.BoxGeometry(0.025,0.1,0.02), glow, X(px), Y(262), s*0.4);
    }
    // слабое пламя сзади
    const back = new T.Group(); back.position.x = X(725);
    for (const [r,m] of [[0.2,soft],[0.07,hot]]) back.add(new T.Mesh(
      new T.ConeGeometry(r,0.6,24,1,true).translate(0,0.3,0).rotateZ(-Math.PI/2), m));
    model.add(back);

    // бегущее кольцо сканирования
    const scan = ring(400, 70, 1.5, glow);

    // дуло смотрит вперёд по ходу мото
    model.rotation.y = o.forward * Math.PI/2; model.scale.setScalar(o.size);
    const object = new T.Group(); object.add(model); object.visible = false;

    let active = false, p = 0, time = 0;
    const off = new T.Vector3(), pos = new T.Vector3(), quat = new T.Quaternion();

    return {
      object, o,
      show() { active = true; },
      hide() { active = false; },
      // dt - секунды за кадр, moto - объект мотоцикла
      update(dt, moto) {
        time += dt;
        p = Math.max(0, Math.min(1, p + (active ? dt : -dt) * 1.4));
        // мерцание голограммы во время появления
        object.visible = p > 0 && (p === 1 || Math.random() < 0.35 + p);
        const e = 1 - Math.pow(1 - p, 3);
        // вылетает сбоку и становится впереди мото
        off.set(o.side * -o.forward * (o.x + (1-e)*2.5), o.y + Math.sin(time*2.5)*0.07, o.forward * o.z);
        moto.getWorldPosition(pos); moto.getWorldQuaternion(quat);
        object.position.copy(off.applyQuaternion(quat).add(pos)); object.quaternion.copy(quat);
        model.scale.set(o.size*e, o.size*o.thin*(0.1 + 0.9*e), o.size*o.thin*e);
        model.rotation.z = Math.sin(time*1.7)*0.03;
        const pulse = 1 + Math.sin(time*14)*0.12;
        back.scale.set(2 - pulse, pulse, pulse);
        soft.opacity = 0.22 + Math.sin(time*6)*0.08;
        scan.position.x = X(110) + (time*0.9 % 1) * 3;
      }
    };
  }
  return { create };
})();
const HoloCannon = (() => {
  // opts: side 1 = справа, -1 = слева; forward -1 = мото едет в -Z, 1 = в +Z
  function create(T, opts = {}) {
    const o = Object.assign({ side:1, forward:-1, size:0.6, thin:0.65, x:1.1, y:1.1, z:0.9 }, opts);
    const mat = (color, opacity, add) => new T.MeshBasicMaterial({ color, transparent:true, opacity,
      blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite:!add && opacity > 0.7 });
    const white = mat(0xcfe4ff, 0.82), dark = mat(0x0a1e55, 0.72),
          glow = mat(0x1fa8ff, 1, true), hot = mat(0xc8f4ff, 1, true), soft = mat(0x0066ff, 0.28, true);
    const edge = new T.LineBasicMaterial({ color:0x55ccff, transparent:true, opacity:0.8, blending:T.AdditiveBlending });
    const model = new T.Group();
    const X = px => (px - 400)/200, Y = py => (265 - py)/200;   // координаты с картинки

    function add(geo, m, x=0, y=0, z=0, lines) {
      const mesh = new T.Mesh(geo, m); mesh.position.set(x,y,z); model.add(mesh);
      if (lines) mesh.add(new T.LineSegments(new T.EdgesGeometry(geo, 30), edge));
      return mesh;
    }
    const tube = (p1, p2, r, m, py=265, z=0, lines) => add(new T.CylinderGeometry(r/200, r/200, (p2-p1)/200, 32)
      .rotateZ(Math.PI/2), m, X((p1+p2)/2), Y(py), z, lines);
    const ring = (px, r, w, m) => add(new T.TorusGeometry(r/200, w/200, 12, 48).rotateY(Math.PI/2), m, X(px));
    function plate(pts, depth, m, z=0) {
      const s = new T.Shape(pts.map(p => new T.Vector2(X(p[0]), Y(p[1]))));
      const geo = new T.ExtrudeGeometry(s, { depth, bevelThickness:0.025, bevelSize:0.02, bevelSegments:3 });
      return add(geo.translate(0,0,-depth/2), m, 0,0,z, true);
    }

    // ствол и дуло
    tube(100,180,34,dark,267,0,true); ring(106,31,6,glow); ring(108,19,3,hot); ring(150,36,3,soft);
    tube(175,680,34,dark,265,0,true);
    // светящийся стержень с обеих сторон
    for (const z of [-0.185,0.185]) {
      tube(255,600,9,glow,263,z); tube(260,595,4,hot,263,z*1.04); tube(250,605,17,soft,263,z);
      for (const px of [430,550]) tube(px-9,px+9,15,glow,263,z);
    }
    // белая броня
    plate([[150,236],[185,220],[240,215],[350,218],[335,234],[215,238],[180,248]], 0.46, white);
    plate([[330,221],[650,206],[690,218],[665,234],[340,236]], 0.44, white);
    plate([[180,298],[225,286],[300,302],[660,286],[650,308],[470,320],[235,320],[200,314]], 0.46, white);
    plate([[318,218],[385,190],[500,186],[575,204],[560,214],[345,216]], 0.34, white);
    plate([[605,238],[655,236],[668,262],[655,288],[605,288],[622,262]], 0.48, white);
    for (const s of [-1,1]) {
      const z = s*0.245;
      plate([[398,202],[488,199],[502,212],[388,214]], 0.015, glow, s*0.2);
      for (const [a,b,py] of [[205,265,226],[560,625,219],[220,275,308],[550,625,300]])
        tube(a,b,4,hot,py,z);
      tube(190,640,3,glow,246,s*0.19); tube(190,640,3,glow,282,s*0.19);
    }
    // нижний диск
    add(new T.CylinderGeometry(0.27,0.18,0.08,32), dark, X(420), Y(322), 0, true);
    add(new T.TorusGeometry(0.21,0.022,12,48).rotateX(Math.PI/2), glow, X(420), Y(332));
    // задний блок
    tube(650,705,54,dark,262,0,true); tube(690,722,64,white,262,0,true); tube(703,730,50,dark,262,0,true);
    ring(687,58,4,glow); ring(724,54,5,glow); ring(734,30,6,hot);

    // лучи: спереди тонкий, сзади реактивный
    const beam = (len, r, x, dir) => {
      const g = new T.Group(); g.position.set(x, 0, 0);
      for (const [k,m] of [[1,soft],[0.3,hot]]) {
        const c = new T.Mesh(new T.ConeGeometry(r*k, len, 24, 1, true)
          .translate(0, len/2, 0).rotateZ(-dir*Math.PI/2), m);
        g.add(c);
      }
      model.add(g); return g;
    };
    const front = beam(1.1, 0.07, X(100), -1), back = beam(0.8, 0.26, X(732), 1);

    // бегущее кольцо сканирования
    const scan = ring(400, 70, 1.5, glow);

    // дуло смотрит вперёд по ходу мото
    model.rotation.y = o.forward * Math.PI/2; model.scale.setScalar(o.size);
    const object = new T.Group(); object.add(model); object.visible = false;

    let active = false, p = 0, time = 0;
    const off = new T.Vector3(), pos = new T.Vector3(), quat = new T.Quaternion();

    return {
      object, o,
      show() { active = true; },
      hide() { active = false; },
      // dt - секунды за кадр, moto - объект мотоцикла
      update(dt, moto) {
        time += dt;
        p = Math.max(0, Math.min(1, p + (active ? dt : -dt) * 1.4));
        // мерцание голограммы во время появления
        object.visible = p > 0 && (p === 1 || Math.random() < 0.35 + p);
        const e = 1 - Math.pow(1 - p, 3);
        // вылетает сбоку и становится впереди мото
        off.set(o.side * -o.forward * (o.x + (1-e)*2.5), o.y + Math.sin(time*2.5)*0.07, o.forward * o.z);
        moto.getWorldPosition(pos); moto.getWorldQuaternion(quat);
        object.position.copy(off.applyQuaternion(quat).add(pos)); object.quaternion.copy(quat);
        model.scale.set(o.size*e, o.size*o.thin*(0.1 + 0.9*e), o.size*o.thin*e);
        model.rotation.z = Math.sin(time*1.7)*0.03;
        const pulse = 1 + Math.sin(time*14)*0.12;
        front.scale.set(pulse, pulse, pulse); back.scale.set(2 - pulse, pulse, pulse);
        soft.opacity = 0.22 + Math.sin(time*6)*0.08;
        scan.position.x = X(110) + (time*0.9 % 1) * 3;
      }
    };
  }
  return { create };
})();
const HoloRocket = (() => {
  // ракета стартует из object.position и летит в сторону -Z, в конце взрыв
  function create(T, opts = {}) {
    const o = Object.assign({ length:22, flight:1.1, blast:1.0, k:1 }, opts);
    const object = new T.Group(); object.visible = false;
    const mat = (color, opacity, add) => new T.MeshBasicMaterial({ color, transparent:true, opacity,
      blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite:!add });
    const silver = mat(0xaab8cc, 0.95), yellow = mat(0xffc21a, 0.95), navy = mat(0x2a3a66, 0.9),
          glow = mat(0x1fa8ff, 0.9, true), hot = mat(0xc8f4ff, 1, true), soft = mat(0x0066ff, 0.35, true);

    // ракета
    const rocket = new T.Group(); rocket.scale.setScalar(1.8); object.add(rocket);
    const part = (geo, m, z) => { const me = new T.Mesh(geo.rotateX(-Math.PI/2), m); me.position.z = z; rocket.add(me); return me; };
    part(new T.CylinderGeometry(0.13, 0.13, 0.7, 24), silver, 0);
    part(new T.ConeGeometry(0.13, 0.3, 24), hot, -0.5);
    for (const z of [-0.22, 0.12]) part(new T.CylinderGeometry(0.135, 0.135, 0.07, 24), yellow, z);
    part(new T.CylinderGeometry(0.09, 0.12, 0.12, 24), navy, 0.41);
    for (let i = 0; i < 4; i++) {
      const g = new T.Group(); g.rotation.z = i*Math.PI/2; rocket.add(g);
      const fin = new T.Mesh(new T.BoxGeometry(0.02, 0.18, 0.22), navy); fin.position.set(0, 0.2, 0.25); g.add(fin);
    }
    // пламя
    const flames = [[0.12, 0.9, soft], [0.08, 0.6, glow], [0.045, 0.35, hot]].map(([r, l, m]) => {
      const me = new T.Mesh(new T.ConeGeometry(r, l, 20, 1, true).translate(0, l/2, 0).rotateX(Math.PI/2), m);
      me.position.z = 0.46; rocket.add(me); return me;
    });

    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,'#fff'); gr.addColorStop(0.3,'rgba(130,220,255,.85)'); gr.addColorStop(1,'rgba(0,60,255,0)');
    g.fillStyle = gr; g.fillRect(0,0,128,128);
    const tex = new T.CanvasTexture(c);
    const sprite = color => { const s = new T.Sprite(new T.SpriteMaterial({ map:tex, color, transparent:true, blending:T.AdditiveBlending, depthWrite:false })); object.add(s); return s; };

    const flash = sprite(0xffffff), core = sprite(0xffffff), halo = sprite(0x1f7bff);
    const smoke = Array.from({length:36}, () => sprite(0x3a8cff));
    const rings = [0,1,2].map(() => { const m = new T.Mesh(new T.TorusGeometry(0.5, 0.025, 8, 48), mat(0x55ccff, 1, true)); object.add(m); return m; });
    const N = 180, pos = new Float32Array(N*3);
    const dirs = Array.from({length:N}, () => new T.Vector3(Math.random()-.5, Math.random()-.5, Math.random()-.5).normalize().multiplyScalar(0.3 + Math.random()));
    const sparks = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)),
      new T.PointsMaterial({ map:tex, size:0.3, color:0xbfeaff, transparent:true, blending:T.AdditiveBlending, depthWrite:false }));
    sparks.frustumCulled = false; object.add(sparks);

    // энергетический взрыв: плазменный шар, купол ударной волны, диск и молнии
    const E = { t:{value:0}, k:{value:0} }, boom = new T.Group(); boom.position.z = -o.length; object.add(boom);
    const ball = (color, wob, pw, gain) => { const me = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({
      uniforms:{ t:E.t, k:E.k, c:{value:new T.Color(color)}, w:{value:wob}, pw:{value:pw}, gn:{value:gain} },
      transparent:true, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide,
      vertexShader:`uniform float t,w; varying vec3 n,v,q; void main(){ q=position;
        float s=sin(position.x*7.+t*19.)*sin(position.y*9.-t*23.)*sin(position.z*8.+t*17.);
        vec4 m=modelViewMatrix*vec4(position*(1.+s*w),1.); n=normalize(normalMatrix*normal); v=-m.xyz; gl_Position=projectionMatrix*m; }`,
      fragmentShader:`uniform vec3 c; uniform float t,k,pw,gn; varying vec3 n,v,q; void main(){
        float rim=pow(1.-abs(dot(normalize(n),normalize(v))),pw);
        float a=sin(q.x*11.+sin(q.y*8.+t*13.)*2.)+sin(q.z*13.-t*11.+sin(q.x*9.)*2.);
        float vein=pow(max(0.,1.-abs(a)),6.);
        gl_FragColor=vec4(c+vein*.6, (rim+vein*.8)*gn*(1.-k)); }` })); boom.add(me); return me; };
    const plasma = ball(0x1fa8ff, 0.22, 1.2, 1.4), dome = ball(0x0055ff, 0.03, 3.0, 1.0);
    const disc = new T.Mesh(new T.RingGeometry(0.82, 1, 64), mat(0x7fd8ff, 1, true)); disc.material.side = T.DoubleSide;
    disc.rotation.x = -Math.PI/2.3; boom.add(disc);
    const arcs = Array.from({length:12}, (_, i) => {
      const l = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(13*3), 3)),
        new T.LineBasicMaterial({ color:i%3 ? 0x55ccff : 0xffffff, transparent:true, blending:T.AdditiveBlending, depthWrite:false }));
      l.userData.d = new T.Vector3(Math.random()-.5, Math.random()-.5, Math.random()-.5).normalize(); l.frustumCulled = false; boom.add(l); return l;
    });

    let time = -1;
    const ease = p => p*p*0.6 + p*0.4;   // разгон
    function update(dt) {
      if (time < 0) return;
      time += dt;
      if (time >= o.flight + o.blast) { time = -1; object.visible = false; return; }
      boom.scale.setScalar(o.k); boom.position.z = -o.length;
      const p = Math.min(1, time/o.flight), b = Math.max(0, (time - o.flight)/o.blast), z = -ease(p)*o.length;
      rocket.visible = p < 1; rocket.position.set(0, 0, z); rocket.rotation.z = time*9;
      flames.forEach(f => f.scale.z = 0.8 + Math.random()*0.5);
      flash.scale.setScalar(Math.max(0, 1 - time/0.25)*3);
      // дымный след
      smoke.forEach((s, i) => {
        const at = i/smoke.length * o.flight, age = time - at;
        s.visible = age > 0 && age < 0.55;
        if (!s.visible) return;
        s.position.set(Math.sin(i*2.4)*age*0.35, Math.cos(i*1.7)*age*0.35, -ease(at/o.flight)*o.length + 0.6);
        s.scale.setScalar(0.3 + age*1.6); s.material.opacity = 0.7*(1 - age/0.55);
      });
      // взрыв
      boom.visible = core.visible = halo.visible = sparks.visible = b > 0;
      rings.forEach((m, i) => {
        m.visible = b > 0; m.position.z = -o.length;
        m.rotation.set(i*1.1 + b*3, i*0.7 + b*2, 0); m.scale.setScalar(0.2 + b*(6 + i*2)); m.material.opacity = (1-b)*(1-b);
      });
      if (b > 0) {
        const out = 1 - Math.pow(1-b, 3);
        E.t.value = time; E.k.value = b;
        plasma.scale.setScalar(0.2 + out*2.3); dome.scale.setScalar(0.3 + out*5);
        disc.scale.setScalar(0.2 + out*7); disc.material.opacity = (1-b)*(1-b);
        core.position.z = halo.position.z = -o.length;
        core.scale.setScalar(Math.max(0, 1 - b*2.5)*7*o.k);
        halo.scale.setScalar((3 + out*9)*o.k); halo.material.opacity = (1-b)*0.8;
        arcs.forEach(l => {
          const q = l.geometry.attributes.position, d = l.userData.d, len = 0.5 + out*4.5;
          for (let j = 0; j <= 12; j++) {
            const f = j/12, n = j ? 0.55 : 0;
            q.setXYZ(j, d.x*len*f + (Math.random()-.5)*n, d.y*len*f + (Math.random()-.5)*n, d.z*len*f + (Math.random()-.5)*n);
          }
          q.needsUpdate = true; l.material.opacity = (1-b) * (Math.random() > 0.3 ? 1 : 0.15);
        });
        dirs.forEach((d, i) => pos.set([d.x*out*5*o.k, d.y*out*5*o.k, -o.length + d.z*out*5*o.k], i*3));
        sparks.geometry.attributes.position.needsUpdate = true; sparks.material.opacity = 1 - b;
      }
    }
    return { object, o, update, fire() { time = 0; object.visible = true; update(0.001); }, get active() { return time >= 0; } };
  }
  return { create };
})();
const HoloBeam = (() => {
  // луч летит из точки object.position в сторону -Z
  function create(T, opts = {}) {
    const o = Object.assign({ length:30, duration:0.5 }, opts);
    const object = new T.Group(); object.visible = false;
    const U = { t:{value:0}, a:{value:0}, head:{value:0} };
    const add = (mesh) => { mesh.frustumCulled = false; object.add(mesh); return mesh; };
    const basic = color => new T.MeshBasicMaterial({ color, transparent:true, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide });

    // слои луча: белое ядро, голубая плазма, синий ореол
    function layer(radius, color, wobble, power) {
      const geo = new T.CylinderGeometry(radius, radius, o.length, 32, 80, true).rotateX(-Math.PI/2).translate(0, 0, -o.length/2);
      add(new T.Mesh(geo, new T.ShaderMaterial({
        uniforms:Object.assign({ c:{value:new T.Color(color)}, w:{value:wobble}, pw:{value:power}, len:{value:o.length} }, U),
        transparent:true, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide,
        vertexShader:`uniform float t,w,len,a; varying float d; varying vec2 u; varying vec3 n,v;
          void main(){ u=uv; d=-position.z/len; vec3 p=position;
            float k=sin(d*90.-t*60.)*.5+sin(d*37.+t*43.+atan(p.y,p.x)*3.);
            p.xy*=(1.+k*w)*(.3+.7*a)*smoothstep(0.,.03,d+.004);
            vec4 m=modelViewMatrix*vec4(p,1.); n=normalize(normalMatrix*normal); v=-m.xyz;
            gl_Position=projectionMatrix*m; }`,
        fragmentShader:`uniform vec3 c; uniform float t,a,head,pw; varying float d; varying vec2 u; varying vec3 n,v;
          void main(){ if(d>head) discard;
            float rim=pow(abs(dot(normalize(n),normalize(v))),pw);
            float flow=.75+.25*sin(d*140.-t*80.+u.x*19.);
            gl_FragColor=vec4(c*flow*1.4, rim*a*(1.-smoothstep(.96,1.,d))); }` })));
    }
    layer(0.07, 0xffffff, 0.12, 0.6);
    layer(0.18, 0x35c8ff, 0.25, 1.5);
    layer(0.48, 0x0055ff, 0.15, 3.0);

    // молнии вокруг луча
    const bolts = [0,1,2,3].map(i => {
      const geo = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(61*3), 3));
      return add(new T.Line(geo, new T.LineBasicMaterial({ color:i%2 ? 0xc8f4ff : 0x3aa0ff, transparent:true, blending:T.AdditiveBlending })));
    });

    // вспышка у начала и ударные кольца
    const dot = document.createElement('canvas'); dot.width = dot.height = 128;
    const g = dot.getContext('2d'), gr = g.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,'#fff'); gr.addColorStop(0.25,'#7fe0ff'); gr.addColorStop(1,'rgba(0,60,255,0)');
    g.fillStyle = gr; g.fillRect(0,0,128,128);
    const tex = new T.CanvasTexture(dot);
    const flash = add(new T.Sprite(new T.SpriteMaterial({ map:tex, blending:T.AdditiveBlending, depthWrite:false, transparent:true })));
    const rings = [0,1,2,3,4].map(() => add(new T.Mesh(new T.TorusGeometry(0.4, 0.02, 8, 48), basic(0x55ccff))));
    const impact = add(new T.Sprite(new T.SpriteMaterial({ map:tex, color:0xbfeaff, blending:T.AdditiveBlending, depthWrite:false, transparent:true })));

    // искры (один объект на всех, не лагает)
    const N = 220, pos = new Float32Array(N*3);
    const seed = Array.from({length:N}, () => [Math.random()*6.28, Math.random(), Math.random(), 0.4+Math.random()]);
    const sparks = add(new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)),
      new T.PointsMaterial({ map:tex, size:0.22, color:0x9fe4ff, transparent:true, blending:T.AdditiveBlending, depthWrite:false })));

    let time = -1;
    function update(dt) {
      if (time < 0) return;
      time += dt;
      const p = time / o.duration;
      if (p >= 1) { time = -1; object.visible = false; return; }
      U.t.value += dt;
      U.head.value = Math.min(1, p / 0.18);                          // луч вылетает
      const a = U.a.value = Math.min(1, p/0.06) * Math.min(1, (1-p)/0.3);  // и гаснет
      const len = o.length * U.head.value;
      bolts.forEach((b, i) => {
        const q = b.geometry.attributes.position;
        for (let j = 0; j <= 60; j++) {
          const d = j/60, ang = d*22 + U.t.value*18 + i*1.57, r = (0.22 + Math.random()*0.22) * Math.min(1, d*12);
          q.setXYZ(j, Math.cos(ang)*r, Math.sin(ang)*r, -d*len);
        }
        q.needsUpdate = true; b.material.opacity = a * (Math.random() > 0.25 ? 1 : 0.2);
      });
      flash.scale.setScalar((1.2 + Math.random()*0.5 + (p < 0.15 ? 2 : 0)) * a);
      impact.visible = U.head.value >= 1; impact.position.z = -o.length; impact.scale.setScalar((3.2 + Math.random()*1.2) * a);
      rings.forEach((m, i) => {
        const k = (p*2.2 + i/5) % 1;
        m.position.z = -k*len*0.6; m.scale.setScalar(0.5 + k*2.2); m.material.opacity = (1-k)*a;
      });
      seed.forEach(([ang, start, rad, sp], i) => {
        const k = (start + p*sp*1.5) % 1, r = 0.15 + rad*0.3 + p*rad*1.6;
        pos.set([Math.cos(ang + p*7)*r, Math.sin(ang + p*7)*r, -k*len], i*3);
      });
      sparks.geometry.attributes.position.needsUpdate = true; sparks.material.opacity = a;
    }
    return { object, update, fire() { time = 0; object.visible = true; update(0.001); }, get active() { return time >= 0; } };
  }
  return { create };
})();

/* ===== ГЕКСАГОНАЛЬНЫЙ ЩИТ ===== */
const HoloShield=(()=>{
 /* настоящие шестиграники на сфере: вершины икосферы становятся центрами ячеек */
 function hexSphere(T){
  const p=new T.IcosahedronGeometry(1,7).attributes.position,map=new Map();
  for(let i=0;i<p.count;i+=3){const t=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,i+k)),c=new T.Vector3().add(t[0]).add(t[1]).add(t[2]).normalize();
   for(const v of t){v.normalize();const key=Math.round(v.x*1000)+','+Math.round(v.y*1000)+','+Math.round(v.z*1000);if(!map.has(key))map.set(key,{v,cs:[]});map.get(key).cs.push(c)}}
  const pos=[],cell=[],edge=[];
  map.forEach(({v,cs})=>{const u=new T.Vector3().crossVectors(v,Math.abs(v.y)<.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize(),w=new T.Vector3().crossVectors(v,u),
    ang=c=>{const d=c.clone().sub(v);return Math.atan2(d.dot(w),d.dot(u))};cs.sort((a,b)=>ang(a)-ang(b));
   cs.forEach((a,i)=>{const b=cs[(i+1)%cs.length];[[v,0],[a,1],[b,1]].forEach(([q,e])=>{pos.push(q.x,q.y,q.z);cell.push(v.x,v.y,v.z);edge.push(e)})})});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aCell',new T.Float32BufferAttribute(cell,3));g.setAttribute('aE',new T.Float32BufferAttribute(edge,1));return g}
 function create(T){
  const U={t:{value:0},k:{value:0},inside:{value:0},hp:{value:[0,1,2,3,4,5].map(()=>new T.Vector3(0,0,-1))},ha:{value:[9,9,9,9,9,9]}};
  const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`attribute vec3 aCell;attribute float aE;varying vec3 vC,vN,vV;varying float vE,vY;
    void main(){vC=aCell;vE=aE;vec4 wp=modelMatrix*vec4(position,1.);vY=wp.y;vec4 mv=viewMatrix*wp;vN=normalize(normalMatrix*position);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform float t,k,inside,ha[6];uniform vec3 hp[6];varying vec3 vC,vN,vV;varying float vE,vY;
    void main(){if(vY<.03)discard;
     float line=smoothstep(.8,.96,vE),rim=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);
     float flow=pow(.5+.5*sin(vC.y*7.-t*3.),6.);
     float a=line*(.07+.3*rim+.16*flow)+rim*.1+.008;a*=1.-.6*inside;
     float hit=0.;
     for(int i=0;i<6;i++){float g=ha[i];if(g<1.4){float d=length(vC-hp[i]),f=1.-g/1.4;
       hit+=exp(-d*d*5.)*f*f*1.6+exp(-pow((d-g*1.9)*7.,2.))*f;}}
     hit=min(hit,1.5);
     vec3 c=mix(vec3(.1,.65,1.),vec3(.7,.25,1.),.5+.5*sin(vC.x*3.+t));
     c=mix(c,vec3(.75,1.,1.),clamp(hit*.7,0.,1.));
     a+=hit*(line*.95+.16);
     gl_FragColor=vec4(c*(1.+hit),clamp(a*k,0.,1.));}`});
  const object=new T.Mesh(hexSphere(T),mat);object.frustumCulled=false;object.renderOrder=90;object.visible=false;
  let k=0,n=0;const radii=new T.Vector3(1.15,1.25,1.5),center=new T.Vector3(0,.75,0);
  return{object,center,radii,
   hit(dir){const i=n++%6;U.hp.value[i].copy(dir);U.ha.value[i]=0},
   /* remain — сколько секунд щит ещё работает */
   update(dt,remain,inside){U.t.value+=dt;for(let i=0;i<6;i++)U.ha.value[i]+=dt;
    k=Math.max(0,Math.min(1,k+(remain>0?dt*2.5:-dt*4)));object.visible=k>0;U.inside.value=inside?1:0;
    U.k.value=k*(remain>0&&remain<1.5?.55+.45*Math.sin(U.t.value*28):1);
    const s=.6+.4*(1-Math.pow(1-k,3));object.position.copy(center);object.scale.set(radii.x*s,radii.y*s,radii.z*s)}}}
 return{create}})();

/* ===== МАСЛО ===== */
const HoloOil=(()=>{
 const rnd=(a,b)=>a+Math.random()*(b-a);
 function blob(T){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  const shape=(cx,cy,r,j)=>{const pts=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2,q=r*rnd(1-j,1+j);pts.push([cx+Math.cos(a)*q,cy+Math.sin(a)*q])}
   x.beginPath();x.moveTo((pts[13][0]+pts[0][0])/2,(pts[13][1]+pts[0][1])/2);pts.forEach((p,i)=>{const n=pts[(i+1)%14];x.quadraticCurveTo(p[0],p[1],(p[0]+n[0])/2,(p[1]+n[1])/2)});x.closePath()};
  x.fillStyle='rgba(8,5,16,.93)';shape(128,128,94,.24);x.fill();
  x.lineWidth=14;x.strokeStyle='rgba(190,90,255,1)';x.stroke();x.lineWidth=4;x.strokeStyle='rgba(90,240,255,1)';x.stroke();
  for(let i=0;i<9;i++){const a=rnd(0,6.28),d=rnd(100,118);x.fillStyle='rgba(8,5,16,.9)';shape(128+Math.cos(a)*d,128+Math.sin(a)*d,rnd(4,11),.2);x.fill()}
  const hues=['rgba(60,220,255,.55)','rgba(255,70,200,.4)','rgba(120,255,160,.3)','rgba(255,255,255,.5)'];
  for(let i=0;i<14;i++){x.strokeStyle=hues[i%4];x.lineWidth=rnd(1.5,5);x.beginPath();x.arc(128+rnd(-25,25),128+rnd(-25,25),rnd(18,66),rnd(0,6),rnd(0,6)+.9);x.stroke()}
  return new T.CanvasTexture(c)}
 function create(T,scene,gy){
  gy=gy||(()=>0);const UP=new T.Vector3(0,1,0),nv=new T.Vector3(),qy=new T.Quaternion();
  const tex=[blob(T),blob(T),blob(T)],geo=new T.PlaneGeometry(2,2);geo.rotateX(-Math.PI/2);
  const list=Array.from({length:48},(_,i)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex[i%3],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));
   m.visible=false;m.renderOrder=20+i*.01;m.frustumCulled=false;scene.add(m);return{m,on:false,x:0,z:0,r:0,age:0,id:0}});
  /* струя капель из-под заднего колеса */
  const N=90,pos=new Float32Array(N*3),vel=new Float32Array(N*3);for(let i=0;i<N;i++)pos[i*3+1]=-99;
  const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(pos,3));
  const drops=new T.Points(dg,new T.PointsMaterial({color:0x8a3cff,size:.24,transparent:true,opacity:.95,depthWrite:false}));drops.frustumCulled=false;scene.add(drops);
  let pour=0,next=0,li=0,di=0,id=0;const floor=new Float32Array(N);
  function splash(x,z){const o=list[li++%list.length];Object.assign(o,{on:true,x:x+rnd(-1.6,1.6),z:z+rnd(-1.6,1.6),r:rnd(3.2,4.6),age:0,id});
   const y=gy(o.x,o.z);o.m.position.set(o.x,y+.12,o.z);nv.set(gy(o.x-1.5,o.z)-gy(o.x+1.5,o.z),3,gy(o.x,o.z-1.5)-gy(o.x,o.z+1.5)).normalize();o.m.quaternion.setFromUnitVectors(UP,nv).multiply(qy.setFromAxisAngle(UP,rnd(0,6.28)));o.m.visible=true;o.m.scale.setScalar(.2)}
  const size=o=>o.r*(1-Math.pow(1-Math.min(1,o.age/1.2),3));
  return{
   spill(){id++;pour=1.2;next=0},
   /* src — точка слива (мировые координаты), vx,vz — скорость мото */
   update(dt,src,vx,vz){
    if(pour>0){pour-=dt;next-=dt;if(next<=0){next=.11;splash(src.x,src.z)}
     for(let n=0;n<4;n++){const k=di++%N;pos[k*3]=src.x+rnd(-.12,.12);pos[k*3+1]=src.y;pos[k*3+2]=src.z+rnd(-.12,.12);floor[k]=gy(src.x,src.z);vel[k*3]=vx*.6+rnd(-1.5,1.5);vel[k*3+1]=rnd(-1,1.2);vel[k*3+2]=vz*.6+rnd(-1.5,1.5)}}
    for(let k=0;k<N;k++){if(pos[k*3+1]<floor[k]+.08){pos[k*3+1]=-99;continue}vel[k*3+1]-=9.8*dt;pos[k*3]+=vel[k*3]*dt;pos[k*3+1]+=vel[k*3+1]*dt;pos[k*3+2]+=vel[k*3+2]*dt}
    dg.attributes.position.needsUpdate=true;
    for(const o of list){if(!o.on)continue;o.age+=dt;if(o.age>60){o.on=false;o.m.visible=false;continue}
     o.m.scale.setScalar(Math.max(.2,size(o)));o.m.material.opacity=Math.min(1,(60-o.age)/4)}},
   /* номер разлива под точкой или 0 */
   touch(x,z,min){for(const o of list)if(o.on&&o.age>(min||.1)&&Math.hypot(x-o.x,z-o.z)<size(o)*.9)return o.id;return 0}}}
 return{create}})();

/* ===== ПРЕДМЕТЫ ===== */
const HoloItems = (() => {
  const COLORS = { nitro:0x22eeff, energy_cannon:0x3388ff, armor_shield:0x9966ff,
                   lightning_battery:0x00ffcc, rocket_launcher:0xff44cc, oil_canister:0xffbb22 };
  const W=0xe6edf5, G=0x6b7890, K=0x232b3d, B=0x22ccff, Y=0xffc61a;
  const LABELS = { nitro:'Нитро NOS', energy_cannon:'Энергопушка', armor_shield:'Щит',
                   lightning_battery:'Батарея', rocket_launcher:'Ракета', oil_canister:'Масло' };
  let T, hexTex;

  // непрозрачный материал, виден даже без света в сцене
  const solid = c => new T.MeshPhongMaterial({ color:c, shininess:60,
    emissive:new T.Color(c).multiplyScalar(0.3) });
  const glow = c => new T.MeshBasicMaterial({ color:c });
  const glass = c => new T.MeshPhongMaterial({ color:c, emissive:c, emissiveIntensity:0.4,
    transparent:true, opacity:0.35, depthWrite:false });

  function add(g, geo, m, x=0, y=0, z=0) {
    const o = new T.Mesh(geo, m); o.position.set(x,y,z); g.add(o); return o;
  }
  // box со скруглёнными краями
  function box(g,w,h,d,m,x,y,z) {
    const b = Math.min(w,h,d)*0.3;
    if (m.blending === T.AdditiveBlending) return add(g, new T.BoxGeometry(w,h,d), m, x,y,z);
    const geo = new T.ExtrudeGeometry(new T.Shape([[-1,-1],[1,-1],[1,1],[-1,1]].map(
      p => new T.Vector2(p[0]*(w/2-b), p[1]*(h/2-b)))),
      { depth:d-2*b, bevelThickness:b, bevelSize:b, bevelSegments:4 });
    return add(g, geo.translate(0,0,b-d/2), m, x,y,z);
  }
  // гладкий цилиндр вдоль X и вдоль Y
  const cyl = (g,r,len,m,x=0,r2=r,y=0) =>
    add(g, new T.CylinderGeometry(r2,r,len,32).rotateZ(-Math.PI/2), m, x,y);
  const vcyl = (g,r,len,m,y=0) => add(g, new T.CylinderGeometry(r,r,len,32), m, 0,y);
  const ball = (g,r,m,x=0) => add(g, new T.SphereGeometry(r,32,16), m, x);
  // плоская фигура с фаской
  function flat(g, pts, depth, m, z=0) {
    const s = new T.Shape(pts.map(p => new T.Vector2(p[0],p[1])));
    return add(g, new T.ExtrudeGeometry(s, { depth, bevelThickness:0.02,
      bevelSize:0.015, bevelSegments:3 }), m, 0,0,z);
  }
  const BOLT = [[0.08,0.35],[-0.2,-0.04],[-0.01,-0.03],[-0.09,-0.35],[0.2,0.07],[0.01,0.05]];
  const DROP = [[0,0.24],[0.08,0.1],[0.14,-0.02],[0.13,-0.11],[0.07,-0.17],[0,-0.18],
                [-0.07,-0.17],[-0.13,-0.11],[-0.14,-0.02],[-0.08,0.1]];

  const MODELS = {
    nitro(g) {                     // баллон NOS
      const blue = solid(0x1253d6), brass = solid(0xc99a2e);
      vcyl(g,0.36,1.05,blue,-0.15);
      add(g,new T.SphereGeometry(0.36,32,16,0,Math.PI*2,0,Math.PI/2),blue,0,0.375);
      add(g,new T.SphereGeometry(0.36,32,16,0,Math.PI*2,Math.PI/2,Math.PI/2),blue,0,-0.675).scale.y = 0.35;
      vcyl(g,0.12,0.2,solid(G),0.78); box(g,0.3,0.18,0.2,brass,0,0.94,0);
      cyl(g,0.06,0.25,brass,0.24,0.06,0.94); vcyl(g,0.15,0.07,solid(0xd61f2c),1.08);
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
      const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,512,256);
      x.textAlign = 'center'; x.font = 'italic 900 170px sans-serif';
      x.fillStyle = '#d61f2c'; x.fillText('NOS',250,175);
      x.fillStyle = '#1253d6'; x.fillRect(40,200,432,22);
      const map = new T.CanvasTexture(cv);
      // этикетка спереди и сзади
      for (const a of [-1,Math.PI-1])
        add(g,new T.CylinderGeometry(0.367,0.367,0.55,24,1,true,a,2),
          new T.MeshBasicMaterial({ map }),0,-0.15);
    },
    energy_cannon(g) {             // энергетическая пушка с плазменным шаром
      cyl(g,0.2,1.3,solid(K));
      cyl(g,0.09,1.1,glow(B),0,0.09,0.17); cyl(g,0.09,1.1,glow(B),0,0.09,-0.17);
      for (const z of [-0.2,0.2]) box(g,1.0,0.07,0.04,glow(B),0,0,z);
      box(g,1.15,0.14,0.36,solid(W),-0.05,0.29,0); box(g,0.55,0.18,0.26,solid(W),0.15,0.42,0);
      box(g,0.3,0.05,0.28,glow(B),0.15,0.52,0); box(g,0.95,0.12,0.34,solid(W),-0.05,-0.29,0);
      cyl(g,0.36,0.34,solid(W),0.75); cyl(g,0.39,0.08,solid(K),0.9); cyl(g,0.375,0.06,glow(B),0.72);
      cyl(g,0.27,0.22,solid(K),-0.72);
      add(g,new T.TorusGeometry(0.23,0.05,16,48).rotateY(Math.PI/2),glow(B),-0.86);
      ball(g,0.14,glow(0xeaffff),-1.02);
      const aura = glass(B); ball(g,0.24,aura,-1.02);
      box(g,0.22,0.45,0.2,solid(K),0.3,-0.52,0).rotation.z = 0.3;
    },
    armor_shield(g) {              // бронещит с окном и Y-накладками
      const out = [[-0.3,0.85],[0.3,0.85],[0.65,0.6],[0.58,0],[0.3,-0.6],[0.08,-0.85],
                   [-0.08,-0.85],[-0.3,-0.6],[-0.58,0],[-0.65,0.6]];
      const sc = k => out.map(p => [p[0]*k,p[1]*k]);
      flat(g,out,0.12,solid(G),-0.06);
      for (const s of [-1,1]) {      // одинаково спереди и сзади
        const side = new T.Group(); if (s<0) side.rotation.y = Math.PI; g.add(side);
        flat(side,sc(0.86),0.04,solid(K),0.07);
        flat(side,[[-0.37,0.66],[0.37,0.66],[0.27,0.38],[-0.27,0.38]],0.05,solid(W),0.11);
        flat(side,[[-0.29,0.61],[0.29,0.61],[0.22,0.43],[-0.22,0.43]],0.02,glow(0x8ff0ff),0.18);
        flat(side,[[-0.68,0.27],[-0.2,0.1],[0,0.2],[0.2,0.1],[0.68,0.27],[0.62,0.05],[0.2,-0.14],
          [0.07,-0.75],[-0.07,-0.75],[-0.2,-0.14],[-0.62,0.05]],0.08,solid(W),0.13);
        flat(side,[[-0.11,0.08],[0.11,0.08],[0.11,-0.08],[0,-0.19],[-0.11,-0.08]],0.04,solid(G),0.23);
        for (const d of [-1,1]) {
          box(side,0.06,0.36,0.04,glow(B),d*0.34,-0.24,0.14).rotation.z = d*0.45;
          for (const y of [0.56,-0.36]) ball(side,0.055,solid(W),d*(y>0?0.52:0.4)).position.set(d*(y>0?0.52:0.4),y,0.13);
        }
      }
    },
    lightning_battery(g) {         // батарейка с плюсом и молнией
      vcyl(g,0.45,1.2,solid(0x1464a8)); vcyl(g,0.47,0.2,solid(W),0.6); vcyl(g,0.47,0.2,solid(W),-0.6);
      vcyl(g,0.17,0.2,solid(G),0.79);
      for (const s of [-1,1]) flat(g,BOLT.map(p=>[p[0]*1.2,p[1]*1.2]),0.05,glow(Y),s>0?0.46:-0.51);
    },
    rocket_launcher(g) {           // труба с торчащей красной ракетой
      cyl(g,0.3,1.3,solid(0x55703f),0.2); cyl(g,0.35,0.14,solid(K),-0.45);
      cyl(g,0.3,0.25,solid(K),0.97,0.42);
      cyl(g,0.2,0.25,solid(W),-0.6); cyl(g,0.01,0.45,solid(0xe8262f),-0.95,0.23);
      for (const y of [-1,1]) box(g,0.18,0.14,0.04,solid(0xe8262f),-0.58,y*0.24,0).rotation.z = -y*0.4;
      box(g,0.2,0.45,0.18,solid(K),0.1,-0.44,0); box(g,0.18,0.35,0.16,solid(K),0.55,-0.4,0);
      box(g,0.35,0.18,0.14,solid(K),0.05,0.39,0);
    },
    oil_canister(g) {              // бочка масла с каплей
      vcyl(g,0.48,1.3,solid(0xf0a500));
      for (const y of [-0.64,-0.23,0.23,0.64]) vcyl(g,0.51,0.08,solid(K),y);
      vcyl(g,0.1,0.1,solid(G),0.7).position.x = 0.22;
      for (const s of [-1,1]) flat(g,DROP,0.03,glow(0x111111),s>0?0.49:-0.52);
    }
  };

  function hexTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), R = 26, dx = R*Math.sqrt(3), dy = R*1.5;
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0,0,256,256);
    x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 2.5;
    for (let row=0; row<9; row++) for (let col=0; col<8; col++) {
      x.beginPath();
      for (let i=0; i<6; i++) {
        const a = Math.PI/3*i + Math.PI/6;
        x.lineTo(col*dx + (row%2)*dx/2 + R*Math.cos(a), row*dy + R*Math.sin(a));
      }
      x.closePath(); x.stroke();
    }
    x.lineWidth = 10; x.strokeRect(0,0,256,256);
    return new T.CanvasTexture(c);
  }

  function create(THREE, name, size = 1.4) {
    if (!MODELS[name]) throw new Error('Нет предмета: ' + name);
    T = THREE; hexTex = hexTex || hexTexture();
    const color = COLORS[name], group = new T.Group(), body = new T.Group(), item = new T.Group();
    const holo = o => new T.MeshBasicMaterial(Object.assign({ color, transparent:true,
      depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide }, o));

    // стенки: прозрачная гексагональная голограмма
    add(body, new T.BoxGeometry(size,size,size), holo({ map:hexTex, opacity:0.45 })).renderOrder = 1;
    const h = size/2, m = holo({ opacity:1 }), w = size*0.025;
    for (let axis=0; axis<3; axis++) for (const a of [-h,h]) for (const b of [-h,h]) {
      const d = [w,w,w]; d[axis] = size + w;
      const p = [a,b]; p.splice(axis,0,0);
      box(body, ...d, m, ...p);
    }

    // модель: центрируется и вписывается внутрь куба
    const model = new T.Group(); MODELS[name](model);
    const bb = new T.Box3().setFromObject(model);
    const c = bb.getCenter(new T.Vector3()), s = bb.getSize(new T.Vector3());
    const k = size*0.74 / Math.max(s.x, s.y, s.z);
    model.scale.setScalar(k); model.position.copy(c).multiplyScalar(-k);
    item.add(model);
    item.rotation.z = { nitro:-0.3, energy_cannon:-0.25, rocket_launcher:-0.3 }[name] || 0;
    const spin = new T.Group(); spin.add(item);

    body.add(spin);
    add(group, new T.RingGeometry(size*0.45, size*0.6, 6), holo({ opacity:0.5 }), 0, -size*0.85, 0)
      .rotation.x = -Math.PI/2;
    group.add(body);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
    const x = cv.getContext('2d'); x.font = 'bold 56px sans-serif'; x.textAlign = 'center';
    x.fillStyle = '#fff'; x.fillText(LABELS[name], 256, 66);
    const tag = new T.Sprite(new T.SpriteMaterial({ map:new T.CanvasTexture(cv), transparent:true, depthWrite:false }));
    tag.scale.set(size*1.4, size*0.2625, 1); tag.position.y = size*0.82; group.add(tag);
    group.userData = { itemName:name, body, spin };
    return group;
  }

  function update(group, time) {
    const { body, spin } = group.userData;
    body.rotation.y = time*0.5;
    spin.rotation.y = Math.sin(time*1.2)*0.5 - body.rotation.y;
    body.position.y = Math.sin(time*2)*0.08;
  }

  return { create, update, names:Object.keys(MODELS) };
})();
