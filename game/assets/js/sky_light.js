/* SpaceSky: космос из sky.html (шейдеры без изменений), адаптирован под three r128 без модулей.
   SpaceSky.create(THREE, renderer) -> Mesh; каждый кадр: mesh.position.copy(camera.position); mesh.userData.update(время) */
window.SpaceSky=(function(){
const VERT_BAKE = `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww;
  }
`;
/* живой слой: вращение неба одной матрицей в вершинном шейдере */
const VERT_LIVE = `
  varying vec3 vDir;
  uniform mat3 uRot;
  void main() {
    vDir = uRot * position;
    gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww;
  }
`;

const LIB = `
  float hash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
    return v;
  }
  // направление по азимуту/высоте в градусах (0,0 = прямо по -Z)
  vec3 at(float az, float el) {
    float a = radians(az), e = radians(el);
    return vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e));
  }
  // плоские координаты вокруг направления c (в радианах)
  bool local(vec3 d, vec3 c, float roll, out vec2 uv) {
    float z = dot(d, c);
    if (z < 0.35) return false;
    vec3 r = normalize(cross(c, vec3(0.0, 1.0, 0.0)));
    vec3 u = cross(r, c);
    uv = vec2(dot(d, r), dot(d, u)) / z;
    float s = sin(roll), k = cos(roll);
    uv = mat2(k, -s, s, k) * uv;
    return true;
  }
`;

const GAL = `
  varying vec2 vUv;
  uniform float uTwist, uSeed;
  uniform vec3 uIn, uOut;
  ${LIB}
  vec3 galaxy(vec2 p, float twist, vec3 inner, vec3 outer, float seed) {
    float r = length(p);
    if (r > 1.8) return vec3(0.0);
    float a = twist * log(r + 0.08);
    vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;   // закручиваем пространство
    float ang = atan(q.y, q.x);
    float n = fbm(vec3(q * 5.0, seed));
    float fine = fbm(vec3(q * 17.0, seed + 4.0));
    float arms = pow(0.5 + 0.5 * cos(ang * 2.0 + (n - 0.5) * 5.0 + (fine - 0.5) * 2.0), 2.5);
    float fade = exp(-r * r * 1.7);
    vec3 col = mix(inner, outer, smoothstep(0.1, 0.9, r));
    vec3 res = col * fade * (0.12 + 1.5 * arms) * (0.1 + 2.0 * smoothstep(0.38, 0.72, fine));
    // звёздная пыль вдоль рукавов
    vec3 cell = vec3(floor(q * 75.0), seed);
    vec2 f = fract(q * 75.0) - 0.5;
    float h = hash(cell);
    res += mix(col, vec3(1.0), 0.6) * step(0.8, h) * smoothstep(0.5, 0.0, length(f)) * fade * (0.3 + arms) * 3.2;
    // ядро
    res += mix(inner, vec3(1.0), 0.6) * (exp(-r * r * 60.0) * 1.3 + exp(-r * 6.0) * 0.55);
    return res;
  }

  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * 1.8;
    vec3 col = galaxy(p, uTwist, uIn, uOut, uSeed) * smoothstep(1.8, 1.25, length(p));
    gl_FragColor = vec4(1.0 - exp(-col * 1.35), 1.0);
  }
`;

const NOISETEX = `
  varying vec3 vDir;
  ${LIB}
  void main() {
    vec3 s = normalize(vDir);
    float land = fbm(s * 3.2);
    gl_FragColor = vec4(land,
      fbm(s * 7.0 + land * 2.0),
      pow(1.0 - abs(2.0 * fbm(s * 4.0 + land * 2.5) - 1.0), 6.0),
      noise(s * 2.0 + 4.0));
  }
`;

/* ---------- неподвижная часть: запекается один раз ---------- */
const BAKE = `
  varying vec3 vDir;
  ${LIB}

  vec3 knot(vec3 d, vec3 c, float s, vec3 col) {
    float x = max(0.0, 1.0 - dot(d, c)) / (s * s);
    return col * (exp(-x * 4.0) * 0.45) + mix(col, vec3(1.0), 0.8) * exp(-x * 60.0);
  }

  vec3 specks(vec3 d) {
    vec3 p = d * 240.0, c = floor(p);
    float h = hash(c);
    if (h < 0.9) return vec3(0.0);
    return mix(vec3(0.55, 0.75, 1.0), vec3(1.0, 0.75, 0.85), hash(c + 5.5))
           * smoothstep(0.3, 0.0, length(fract(p) - 0.5)) * (h - 0.9) * 9.0;
  }

  void main() {
    vec3 d = normalize(vDir);
    vec3 q = d * 2.4;
    vec3 w = vec3(fbm(q), fbm(q + 5.2), fbm(q + 9.1));
    float n  = fbm(q + w * 2.2);
    float n2 = fbm(q * 1.6 + w.zxy * 2.5 + 3.0);

    vec3 col = mix(vec3(0.004, 0.006, 0.035), vec3(0.015, 0.05, 0.17), smoothstep(0.3, 0.7, w.x));

    // диагональная полоса туманности
    float h = dot(d, normalize(vec3(-0.45, 0.85, 0.3)));
    float band = exp(-h * h * 9.0);
    float cloud = smoothstep(0.4, 0.8, n);
    vec3 hue = mix(vec3(0.04, 0.28, 0.75), vec3(0.50, 0.12, 0.75), smoothstep(0.38, 0.62, n2));
    col += hue * cloud * (0.3 + 1.1 * band);

    // тонкие светящиеся нити
    float fil = pow(1.0 - abs(2.0 * fbm(d * 5.5 + w * 3.0) - 1.0), 7.0);
    col += mix(vec3(0.15, 0.55, 1.0), vec3(0.85, 0.35, 1.0), w.y) * fil * (0.08 + 0.55 * band) * smoothstep(0.3, 0.7, n);

    // тёмные пылевые облака
    float dust = smoothstep(0.48, 0.68, fbm(d * 6.0 + w * 2.0));
    col *= 1.0 - dust * 0.6;

    // яркие тёплые и розовые огни
    col += knot(d, at( 18.0, -17.0), 0.075, vec3(1.0, 0.55, 0.25));
    col += knot(d, at( -4.0,  -7.0), 0.032, vec3(1.0, 0.45, 0.55));
    col += knot(d, at( 14.0,  10.0), 0.028, vec3(0.6, 0.75, 1.0));
    col += knot(d, at(-15.0, -12.0), 0.045, vec3(0.35, 0.65, 1.0));
    col += knot(d, at(  2.0,  14.0), 0.022, vec3(1.0, 0.6, 0.4));

    gl_FragColor = vec4(1.0 - exp(-col * 1.35) + specks(d), 1.0);  // мягко, без выжигания
  }
`;


/* ---------- запекаемая часть №2: планеты и сияющие звёзды (один раз, в кубекарту) ---------- */
const STATIC = `
  varying vec3 vDir;
  uniform samplerCube uBg, uNoise;
  uniform float uTime, uPix;
  ${LIB}
  float cover = 0.0;
  // сияющая звезда с лучами и прозрачным ореолом
  vec3 flare(vec3 d, vec3 c, float s, float power) {
    vec2 p;
    if (dot(d, c) < cos(min(s * 1.4, 1.2))) return vec3(0.0);
    if (!local(d, c, 0.0, p)) return vec3(0.0);
    p /= s;
    float r = length(p);
    float pulse = 1.0 + 0.05 * sin(uTime * 1.7);
    vec3 col = vec3(0.9, 0.97, 1.0) * exp(-r * r * 140.0) * 1.4;
    col += vec3(0.35, 0.65, 1.0) * (exp(-r * 9.0) * 0.9 + exp(-r * 2.8) * 0.22);
    col += vec3(0.5, 0.75, 1.0) * (exp(-abs(p.x) * 160.0) * exp(-abs(p.y) * 3.0) + exp(-abs(p.y) * 160.0) * exp(-abs(p.x) * 4.0)) * 0.55;
    col += vec3(0.12, 0.28, 0.7) * (exp(-pow((r - 0.8) * 18.0, 2.0)) * 0.25 + smoothstep(0.82, 0.3, r) * 0.07);
    return col * power * pulse;
  }

  // style 0: тёмная планета с серпом, 1: сияющий прозрачный шар
  void planet(inout vec3 col, vec3 d, vec3 c, float rad, float style, vec3 tone, float seed) {
    vec2 p;
    if (dot(d, c) < cos(radians(rad * 1.9))) return;
    if (!local(d, c, 0.0, p)) return;
    p /= tan(radians(rad));
    float r = length(p);
    if (r > 1.8) return;
    float aa = max(uPix / tan(radians(rad)), 0.002) * 1.5;
    float x = max(r - 1.0, 0.0);
    float side = style < 0.5 ? smoothstep(-0.35, 1.0, dot(p / max(r, 0.001), normalize(vec2(1.0, 0.45)))) : 1.0;
    float halo = (exp(-x * 16.0) * 0.6 + exp(-x * 4.5) * 0.18) * side * smoothstep(1.8, 1.3, r);
    col += tone * halo * step(1.0, r);
    if (r > 1.0 + aa) return;

    vec3 n = vec3(p, sqrt(max(0.0, 1.0 - r * r)));
    float a = uTime * 0.02;
    vec3 s = vec3(n.x * cos(a) + n.z * sin(a), n.y, -n.x * sin(a) + n.z * cos(a));
    vec3 sw = s.zxy * sign(3.5 - seed);
    vec4 nz = textureCube(uNoise, style < 0.5 ? s : sw);
    float land = nz.r;
    float fres = pow(1.0 - n.z, 2.5);
    vec3 surf;
    if (style < 0.5) {
      float light = smoothstep(-0.05, 0.75, dot(n, normalize(vec3(0.95, 0.4, -0.22))));
      surf = vec3(0.004, 0.008, 0.022) + vec3(0.015, 0.03, 0.07) * land;
      vec3 day = mix(vec3(0.05, 0.22, 0.6), vec3(0.7, 0.85, 1.0), smoothstep(0.45, 0.72, nz.g));
      surf += day * light * 1.3;
      float city = step(0.965, hash(floor(s * 70.0))) * smoothstep(0.5, 0.65, land);
      surf += vec3(1.0, 0.7, 0.35) * city * (1.0 - light) * 0.45;
      surf += tone * fres * side * 1.3;
    } else {
      float veins = nz.b;
      surf = mix(vec3(0.03, 0.10, 0.32), tone * 0.65, smoothstep(0.35, 0.68, land));
      surf = mix(surf, vec3(0.45, 0.2, 0.65), smoothstep(0.5, 0.7, nz.a) * 0.6);
      surf += vec3(0.3, 0.9, 0.95) * veins * 0.3;
      surf += mix(tone, vec3(1.0, 0.65, 0.95), smoothstep(-0.2, 0.9, n.x + n.y)) * fres * 1.25;
      surf += vec3(1.0) * pow(max(0.0, dot(n, normalize(vec3(-0.5, 0.6, 0.62)))), 30.0) * 0.45;
      surf = mix(surf, col + surf * 0.6, 0.18);   // чуть просвечивает фон
    }
    float cv = smoothstep(1.0 + aa, 1.0 - aa, r);
    cover = max(cover, cv * (style < 0.5 ? 1.0 : 0.85));
    col = mix(col, surf, cv);
  }


  void main() {
    vec3 d = normalize(vDir);
    vec3 col = textureCube(uBg, d).rgb;
    col += flare(d, at(-10.0, 23.0), 0.34, 1.0);
    col += flare(d, at(-13.0, -9.0), 0.10, 0.7);
    col += flare(d, at(95.0, 30.0), 0.22, 0.8);
    planet(col, d, at( 16.0,  18.0),  4.5, 1.0, vec3(0.20, 0.70, 1.0), 2.0);
    planet(col, d, at( 11.0,  13.0),  1.6, 1.0, vec3(0.55, 0.40, 1.0), 5.0);
    planet(col, d, at( 68.0,  12.0), 26.0, 1.0, vec3(0.20, 0.85, 1.0), 8.0);
    planet(col, d, at( 40.0, -14.0),  9.0, 1.0, vec3(0.30, 0.50, 1.0), 3.0);
    planet(col, d, at(-62.0,  -5.0), 12.0, 1.0, vec3(0.50, 0.35, 1.0), 6.0);
    planet(col, d, at( 13.0, -23.0),  2.6, 0.0, vec3(0.25, 0.45, 0.8), 4.0);
    planet(col, d, at( -4.0, -35.0), 13.0, 0.0, vec3(0.20, 0.60, 1.0), 1.0);
    gl_FragColor = vec4(min(col, vec3(1.0)), 1.0 - cover);   // alpha = «тут нет планеты» (маска для звёзд/галактик)
  }
`;

/* ---------- живая часть (дешёвая): кубекарта + звёзды + вращающиеся галактики + кометы ---------- */
function atV(az, el) { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; }
const f3 = v => 'vec3(' + v.map(x => x.toFixed(6)).join(',') + ')';
function norm(v) { const l = Math.hypot(...v); return v.map(x => x / l); }
function crs(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
/* всё, что раньше считалось в каждом пикселе (at(), cross, cos), считаем один раз здесь */
const GALS = [ [5,2,.36,.45,.45,.09], [-9,23,.27,.30,.12,.14], [13,32,.13,.34,-.10,.18], [150,15,.45,.55,-.60,.07], [-100,35,.28,.70,.90,.10] ];
const COMETS = [ [20,40,7,.35], [-2,14,11,.60], [75,50,9,.10], [-70,45,13,.80] ];
function liveFrag() {
  let g = '', k = 0;
  for (const [az, el, size, squash, roll, speed] of GALS) {
    const c = atV(az, el), r = norm(crs(c, [0, 1, 0])), u = crs(r, c);
    g += `    col += spin(uG${k}, d, ${f3(c)}, ${f3(r)}, ${f3(u)}, ${Math.cos(Math.min(size * 1.8, 1.2)).toFixed(6)}, ${(1 / size).toFixed(6)}, ${squash.toFixed(3)}, ${Math.cos(roll).toFixed(6)}, ${Math.sin(roll).toFixed(6)}, ${speed}) * vis;\n`; k++;
  }
  let cm = '';
  for (const [az, el, per, ph] of COMETS) cm += `    col += comet(d, ${f3(atV(az - 8, el - 9))}, ${az.toFixed(1)}, ${el.toFixed(1)}, ${per.toFixed(1)}, ${ph.toFixed(2)});\n`;
  return `
  varying vec3 vDir;
  uniform samplerCube uBg;
  uniform sampler2D uG0, uG1, uG2, uG3, uG4;
  uniform float uTime, uPix;
  ${LIB}
  vec3 stars(vec3 d, float scale, float density, float size, float power) {
    vec3 p = d * scale, c = floor(p);
    float h = hash(c);
    if (h < 1.0 - density) return vec3(0.0);
    vec3 off = vec3(hash(c + 1.3), hash(c + 2.7), hash(c + 4.1)) - 0.5;
    float dist = length(fract(p) - 0.5 - off * 0.5);
    float r = size * (0.5 + hash(c + 7.7));
    float rr = max(r, uPix * scale);
    float tw = 0.7 + 0.3 * sin(uTime * (1.0 + 3.0 * hash(c + 9.2)) + h * 100.0);
    vec3 tint = mix(vec3(0.55, 0.75, 1.0), vec3(1.0, 0.75, 0.85), hash(c + 5.5));
    return tint * smoothstep(rr, 0.0, dist) * (r / rr) * tw * power;
  }


  // вращающаяся галактика из готовой текстуры; направления и углы посчитаны заранее
  vec3 spin(sampler2D tex, vec3 d, vec3 c, vec3 r, vec3 u, float cth, float isz, float squash, float cr, float sr, float speed) {
    float z = dot(d, c);
    if (z < cth) return vec3(0.0);
    vec2 p = vec2(dot(d, r), dot(d, u)) / z;
    p = vec2(cr * p.x + sr * p.y, -sr * p.x + cr * p.y) * isz;
    p.y /= squash;
    if (dot(p, p) > 3.24) return vec3(0.0);
    float a = uTime * speed, co = cos(a), si = sin(a);
    p = mat2(co, -si, si, co) * p;
    return texture2D(tex, p / 3.6 + 0.5).rgb;
  }
  vec3 comet(vec3 d, vec3 cc, float az, float el, float period, float phase) {
    if (dot(d, cc) < 0.9) return vec3(0.0);
    float t = fract(uTime / period + phase);
    vec3 head = at(az - t * 22.0, el - t * 24.0);
    vec3 tail = at(az - t * 22.0 + 7.0, el - t * 24.0 + 7.6);
    vec3 ab = head - tail;
    float k = clamp(dot(d - tail, ab) / dot(ab, ab), 0.0, 1.0);
    float dist = length(d - tail - ab * k);
    float body = smoothstep(0.0001 + 0.005 * k, 0.0, dist) * k * k;
    float glow = exp(-length(d - head) * 190.0);
    return (vec3(0.45, 0.7, 1.0) * body + vec3(0.9, 0.97, 1.0) * glow * 1.2) * sin(t * 3.1416);
  }


  void main() {
    vec3 d = normalize(vDir);
    vec4 b = textureCube(uBg, d);
    vec3 col = b.rgb;
    float vis = b.a;
    col += (stars(d, 100.0, 0.07, 0.16, 1.2) + stars(d, 32.0, 0.030, 0.09, 1.7)) * vis;
${g}${cm}    col += (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;
}
const LIVE = liveFrag();

function create(renderer) {
  const geo = new THREE.BoxGeometry(2, 2, 2);
  /* игра выключает autoClear — на время запекания включаем, иначе в новых буферах мусор */
  const ac = renderer.autoClear; renderer.autoClear = true;
  const bakeMat = frag => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: VERT_BAKE, fragmentShader: frag });

  function bakeCube(mat, size) {
    const rt = new THREE.WebGLCubeRenderTarget(size, { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const sc = new THREE.Scene();
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    sc.add(m);
    new THREE.CubeCamera(0.1, 10, rt).update(renderer, sc);
    mat.dispose();
    return rt;
  }

  function bakeGalaxy(size, twist, inner, outer, seed) {
    const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false });
    const sc = new THREE.Scene();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }',
      fragmentShader: GAL,
      uniforms: {
        uTwist: { value: twist }, uSeed: { value: seed },
        uIn: { value: new THREE.Vector3(...inner) }, uOut: { value: new THREE.Vector3(...outer) }
      }
    }));
    sc.add(m);
    renderer.setRenderTarget(rt);
    renderer.render(sc, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
    renderer.setRenderTarget(null);
    m.material.dispose();
    return rt.texture;
  }

  /* туманность → шум для планет → планеты и огни в ОДНУ кубекарту (1024), потом промежуточные освобождаем */
  const nebula = bakeCube(bakeMat(BAKE), 768);
  const noise = bakeCube(bakeMat(NOISETEX), 512);
  const stMat = bakeMat(STATIC);
  stMat.uniforms = { uBg: { value: nebula.texture }, uNoise: { value: noise.texture }, uTime: { value: 0 }, uPix: { value: 0.0016 } };
  const all = bakeCube(stMat, 1024);
  nebula.dispose(); noise.dispose();

  const uniforms = {
    uBg: { value: all.texture },
    uG0: { value: bakeGalaxy(1024, 4.5, [1.0, 0.65, 0.85], [0.18, 0.35, 1.0], 1) },
    uG1: { value: bakeGalaxy(768, 3.0, [0.6, 0.85, 1.0], [0.10, 0.45, 1.0], 2) },
    uG2: { value: bakeGalaxy(384, 3.5, [1.0, 0.55, 0.95], [0.45, 0.20, 0.9], 3) },
    uG3: { value: bakeGalaxy(768, 4.0, [1.0, 0.7, 0.6], [0.45, 0.20, 0.9], 4) },
    uG4: { value: bakeGalaxy(512, 5.0, [0.7, 0.9, 1.0], [0.10, 0.60, 0.9], 5) },
    uTime: { value: 0 }, uPix: { value: 0.001 },
    uRot: { value: new THREE.Matrix3() }
  };
  renderer.autoClear = ac;
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: VERT_LIVE, fragmentShader: LIVE, uniforms });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  const size = new THREE.Vector2();
  mesh.onBeforeRender = (r, s, cam) => {
    r.getDrawingBufferSize(size);
    uniforms.uPix.value = 2 / (cam.projectionMatrix.elements[5] * size.y);
  };
  /* медленное вращение всего неба вокруг наклонной оси (оборот ≈ 9 минут); скорость: mesh.userData.spin (рад/с) */
  const axis = new THREE.Vector3(0.28, 1, 0.18).normalize(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  mesh.userData.spin = 0.0115;
  mesh.userData.update = t => {
    uniforms.uTime.value = t;
    q.setFromAxisAngle(axis, t * mesh.userData.spin);
    m4.makeRotationFromQuaternion(q);
    uniforms.uRot.value.setFromMatrix4(m4);
  };
  mesh.userData.uniforms = uniforms;
  return mesh;
}


return { create: (THREE_, renderer) => create(renderer) };
})();
