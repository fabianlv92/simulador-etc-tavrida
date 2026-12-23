// Entorno: cielo, sol, terreno, ruta, vegetación, tránsito y móvil de ANDE.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Carga las texturas de los modelos como <img>: ImageBitmapLoader usa fetch(blob:) y algunos sitios lo bloquean.
export function cargador() { return new GLTFLoader().register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'texturas-img' }; }); }

export const SOL = new THREE.Vector3(0.52, 0.60, 0.62).normalize();
const NUM_MOVIL = '1585'; // va en las puertas y en el portón
const BASE = new URL('../assets/', import.meta.url).href;
const RUTA = { x0: -12.6, x1: -5.6 }, BANQUINA = -2.7;

let semilla = 12345;
export const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ruido de valor en CPU: decide dónde hay pasto y dónde tierra (mismo mapa para el suelo y las matas)
const perm = Array.from({ length: 4096 }, () => azar());
const h2 = (i, j) => perm[(((i * 73856093) ^ (j * 19349663)) >>> 0) % 4096];
function ruido(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = suave(0, 1, x - i), v = suave(0, 1, y - j);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
}
const fbm = (x, y) => ruido(x, y) * 0.55 + ruido(x * 2.1 + 9, y * 2.1) * 0.28 + ruido(x * 4.7, y * 4.7 + 5) * 0.17;

// 0 = tierra, 1 = pasto
export function pasto(x, z) {
  let g = suave(0.36, 0.56, fbm(x * 0.33, z * 0.33));
  const r = Math.hypot(x, z - 0.8);
  g *= suave(1.0, 3.4, r + (fbm(x, z) - 0.5) * 2);
  g = Math.max(g, suave(6, 14, x) * 0.9);
  const b = Math.min(suave(RUTA.x1 - 0.1, RUTA.x1 + 0.2, x), 1 - suave(BANQUINA - 0.5, BANQUINA + 0.4, x + (fbm(x * 2, z * 0.8) - 0.5) * 1.6));
  g *= 1 - b;
  if (x < RUTA.x0 - 0.1) g = suave(0.2, 2.4, RUTA.x0 - x + (fbm(x, z) - 0.5) * 2);
  return g;
}

export class Mundo {
  constructor(renderer, scene, calidad) {
    this.r = renderer; this.s = scene; this.q = calidad;
    this.tl = new THREE.TextureLoader(); this.gl = cargador();
    this.reloj = { value: 0 };
    this.transito = []; this.prox = 6;
  }

  tex(n, rep, color = true) {
    const t = this.tl.load(BASE + n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rep) t.repeat.set(rep, rep);
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy());
    return t;
  }

  async cargar(paso) {
    const s = this.s;
    s.fog = new THREE.Fog(0xc3d3e2, 60, 420);
    // ---- cielo
    const cielo = await this.tl.loadAsync(BASE + 'cielo.jpg');
    cielo.colorSpace = THREE.SRGBColorSpace; cielo.wrapS = THREE.RepeatWrapping; cielo.generateMipmaps = false; cielo.minFilter = THREE.LinearFilter;
    paso();
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: cielo }, g: { value: 1 } },
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform sampler2D t;uniform float g;
        void main(){vec3 r=normalize(d);float el=asin(clamp(r.y,-1.,1.));float az=atan(r.z,r.x)/6.2831853;
        vec2 uv=vec2(az,clamp((el+.10)/1.6708,.002,.998));vec3 c=textureLod(t,uv,0.).rgb;
        c=mix(vec3(.62,.70,.78),c,smoothstep(-.02,.03,r.y));
        c*=1.25;c+=vec3(1.,.93,.8)*smoothstep(.99965,.9999,dot(r,normalize(vec3(.52,.60,.62))))*12.;
        gl_FragColor=vec4(c*g,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    });
    this.domo = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), mat);
    this.domo.frustumCulled = false; this.domo.renderOrder = -10; s.add(this.domo);

    // ---- iluminación por imagen: el mismo cielo sobre un suelo cálido
    const pm = new THREE.PMREMGenerator(this.r), es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), mat));
    const su = new THREE.Mesh(new THREE.CircleGeometry(60, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.33, 0.21), side: THREE.DoubleSide }));
    su.rotation.x = -Math.PI / 2; su.position.y = -2; es.add(su);
    const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping;
    s.environment = pm.fromScene(es, 0, 0.1, 200).texture; s.environmentIntensity = 0.95;
    this.r.toneMapping = tm;

    // ---- sol de la mañana
    const sol = this.sol = new THREE.DirectionalLight(0xffecd2, 4.1);
    sol.castShadow = true;
    const m = this.q.sombra; sol.shadow.mapSize.set(m, m);
    const c = sol.shadow.camera; c.left = -13; c.right = 11; c.top = 13; c.bottom = -12; c.near = 5; c.far = 60;
    sol.shadow.bias = -0.00025; sol.shadow.normalBias = 0.02; sol.shadow.radius = 2.2;
    sol.position.copy(SOL).multiplyScalar(30).add(new THREE.Vector3(-1.5, 3, -3)); sol.target.position.set(-1.5, 3, -3);
    s.add(sol, sol.target);

    this.suelo(); this.ruta(); this.alambrado();
    if (this.q.matas) this.matas();
    await this.arboles(); paso();
    await this.vehiculos(paso);
  }

  suelo() {
    const N = 512, T = 120, d = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i / N - 0.5) * T, z = (j / N - 0.5) * T, k = (j * N + i) * 4;
      d[k] = pasto(x, z) * 255; d[k + 1] = fbm(x * 0.12 + 40, z * 0.12) * 255;
      d[k + 2] = 255 * (suave(RUTA.x1 - 0.2, RUTA.x1 + 0.3, x) * (1 - suave(BANQUINA - 1, BANQUINA + 0.3, x))); d[k + 3] = 255;
    }
    const mapa = new THREE.DataTexture(d, N, N); mapa.magFilter = mapa.minFilter = THREE.LinearFilter; mapa.needsUpdate = true;
    const tierra = this.tex('tierra.jpg'), hierba = this.tex('pasto.jpg'), tn = this.tex('tierra_n.jpg', null, false);
    const m = new THREE.MeshStandardMaterial({ map: tierra, normalMap: tn, roughness: 0.96, normalScale: new THREE.Vector2(1.1, 1.1), envMapIntensity: 0.8 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { mapa: { value: mapa }, hierba: { value: hierba } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;uniform sampler2D mapa,hierba;')
        .replace('#include <map_fragment>', `
          vec2 muv=vW/120.+.5;float lejos=smoothstep(52.,60.,max(abs(vW.x),abs(vW.y)));
          vec4 mk=texture2D(mapa,clamp(muv,.002,.998));
          float g=mix(mk.r,1.,lejos);
          vec3 ti=texture2D(map,vW/3.1).rgb*mix(.86,1.18,texture2D(map,vW/17.).r*2.);
          vec3 grava=vec3(dot(ti,vec3(.42,.42,.3)))*vec3(1.35,1.16,.98);
          ti=mix(ti,grava,mk.b*.55);
          vec3 hi=texture2D(hierba,vW/2.7).rgb;float dl=length(vW);
          hi=mix(hi,texture2D(hierba,vW/19.).rgb,smoothstep(8.,45.,dl)*.75);
          hi*=mix(vec3(1.02,.96,.74),vec3(.80,.90,.72),mk.g)*.92;
          float b=smoothstep(.28,.72,g+(dot(hi,vec3(.9))-dot(ti,vec3(.5)))*.5);
          diffuseColor.rgb*=mix(ti,hi,b);`)
        .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = texture2D( normalMap, vW/3.1 ).xyz * 2.0 - 1.0;');
    };
    const g = new THREE.PlaneGeometry(1000, 1000, 1, 1); g.rotateX(-Math.PI / 2);
    const p = new THREE.Mesh(g, m); p.receiveShadow = true; this.s.add(p);
  }

  ruta() {
    const L = 800, w = RUTA.x1 - RUTA.x0, map = this.tex('asfalto.jpg'), nor = this.tex('asfalto_n.jpg', null, false);
    for (const t of [map, nor]) t.repeat.set(w / 2.2, L / 2.2);
    const g = new THREE.PlaneGeometry(w, L); g.rotateX(-Math.PI / 2);
    const p = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, normalMap: nor, roughness: 0.88, envMapIntensity: 0.7 }));
    p.position.set((RUTA.x0 + RUTA.x1) / 2, 0.02, 0); p.receiveShadow = true; this.s.add(p);
    const bl = new THREE.MeshStandardMaterial({ color: 0xc9c7bd, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    const am = new THREE.MeshStandardMaterial({ color: 0xd19a16, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const x of [RUTA.x0 + 0.25, RUTA.x1 - 0.25]) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, L).rotateX(-Math.PI / 2), bl); l.position.set(x, 0.026, 0); l.receiveShadow = true; this.s.add(l);
    }
    const n = 80, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 4).rotateX(-Math.PI / 2), am, n), M = new THREE.Matrix4();
    for (let i = 0; i < n; i++) im.setMatrixAt(i, M.makeTranslation((RUTA.x0 + RUTA.x1) / 2, 0.026, (i - n / 2) * 9));
    im.receiveShadow = true; im.frustumCulled = false; this.s.add(im);
  }

  alambrado() {
    const n = 90, g = new THREE.CylinderGeometry(0.07, 0.085, 1.45, 8), M = new THREE.Matrix4(), E = new THREE.Euler();
    const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x6b5a49, roughness: 0.95, map: this.tex('hormigon.jpg') }), n);
    for (let i = 0; i < n; i++) {
      M.makeRotationFromEuler(E.set((azar() - 0.5) * 0.08, azar() * 6, (azar() - 0.5) * 0.08)); M.setPosition(5.2, 0.66, (i - n / 2) * 3.4 + 1); im.setMatrixAt(i, M);
    }
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.s.add(im);
    const h = new THREE.MeshStandardMaterial({ color: 0x8d8f90, metalness: 0.8, roughness: 0.5 });
    for (const y of [0.45, 0.78, 1.1, 1.3]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 300, 4).rotateX(Math.PI / 2), h); c.position.set(5.12, y, 0); this.s.add(c); }
  }

  matas() {
    // una mata = hojas curvas; se repite con instancias y se mueve con el viento
    const pos = [], col = [], nor = [], idx = [], H = 22;
    for (let b = 0; b < H; b++) {
      const a = azar() * 6.28, r = azar() * 0.07, l = 0.20 + azar() * 0.30, w = 0.006 + azar() * 0.005, cur = 0.35 + azar() * 0.9, cx = Math.cos(a), cz = Math.sin(a), t = azar();
      const c0 = [0.10 + t * 0.05, 0.13 + t * 0.03, 0.03], c1 = [0.30 + t * 0.20, 0.40 + t * 0.10, 0.10 + t * 0.04], base = pos.length / 3;
      for (let k = 0; k <= 4; k++) {
        const f = k / 4, y = l * f * (1 - 0.35 * f * cur), o = r + l * cur * f * f * 0.75, ww = w * (1 - f * 0.92);
        for (const s of [-1, 1]) {
          pos.push(cx * o - cz * ww * s, y, cz * o + cx * ww * s); nor.push(cx * 0.25, 1, cz * 0.25);
          for (let q = 0; q < 3; q++) col.push(c0[q] + (c1[q] - c0[q]) * f);
        }
        if (k < 4) { const i = base + k * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75, envMapIntensity: 0.7 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.reloj = this.reloj;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float reloj;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec2 q=vec2(instanceMatrix[3].x,instanceMatrix[3].z);
          float vi=sin(reloj*1.7+q.x*.7+q.y*.5)*.5+sin(reloj*3.9+q.x*2.3)*.2;
          transformed.xz+=vec2(.9,.4)*vi*position.y*position.y*.55;`);
    };
    const n = this.q.matas, im = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
    let k = 0, lim = n * 40;
    while (k < n && lim-- > 0) {
      const rr = 1 + Math.pow(azar(), 0.75) * 30, a = azar() * 6.28, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (x < RUTA.x1 + 0.2 && x > RUTA.x0 - 0.4) continue;
      if (Math.abs(x) < 0.45 && z > -0.5 && z < 2.4) continue;
      if (pasto(x, z) < 0.35 + azar() * 0.5) continue;
      const e = (0.55 + azar() * 0.75) * (1 + suave(5, 20, x) * 0.5);
      M.compose(P.set(x, -0.01, z), Q.setFromAxisAngle(Y, azar() * 6.28), S.set(e, e * (0.8 + azar() * 0.5), e)); im.setMatrixAt(k, M);
      const v = 0.75 + azar() * 0.45; im.setColorAt(k, C.setRGB(v * (0.95 + azar() * 0.25), v, v * 0.9)); k++;
    }
    im.count = k; im.receiveShadow = true; im.frustumCulled = false; this.s.add(im);
  }

  async arboles() {
    const nom = ['tree1', 'tree2', 'tree3', 'bush4', 'bush6', 'palm5'], alto = [6.5, 8.5, 8, 2.6, 2.4, 9.5];
    const lista = nom.map(() => []);
    const poner = (k, x, z, e) => lista[k].push([x, z, alto[k] * e]);
    for (let i = 0; i < 520; i++) { // monte al fondo del campo y del otro lado de la ruta
      const der = azar() < 0.55, x = der ? 70 + azar() * 60 : -45 - azar() * 70, z = (azar() - 0.5) * 460;
      poner(Math.floor(azar() * 3), x, z, 0.9 + azar() * 0.9);
    }
    for (let i = 0; i < 60; i++) { const x = der(i) ? 14 + azar() * 60 : -17 - azar() * 28; poner(3 + (i % 2), x, (azar() - 0.5) * 170, 0.5 + azar() * 0.8); }
    function der(i) { return i % 3; }
    for (const [x, z, e] of [[24, -38, 1.0], [38, -70, 1.1], [30, 26, 0.9], [-24, -55, 1.05], [-30, 30, 1], [52, -20, 1.2], [-21, -92, 1]]) poner(5, x, z, e);
    for (const [k, x, z, e] of [[1, 17, -24, 0.9], [0, 21, 12, 1], [2, -19, -30, 1], [1, -22, 14, 1.1], [2, 29, -50, 1.2], [0, -20, -70, 1.2]]) poner(k, x, z, e);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    await Promise.all(nom.map(async (n, k) => {
      const t = await this.tl.loadAsync(`${BASE}arb_${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.49, 0);
      const m = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.42, side: THREE.DoubleSide, color: 0xfff4e2 });
      const im = new THREE.InstancedMesh(g, m, lista[k].length);
      lista[k].forEach(([x, z, e], i) => { M.compose(P.set(x, 0, z), Q.setFromAxisAngle(Y, Math.atan2(-x, -z)), S.set(e * (i % 2 ? 1 : -1), e, e)); im.setMatrixAt(i, M); });
      im.frustumCulled = false; this.s.add(im);
      // sombra suave al pie de los que están cerca
      for (const [x, z, e] of lista[k]) if (Math.hypot(x, z) < 60) {
        const o = new THREE.Mesh(SOMBRA.g, SOMBRA.m()); o.scale.set(e * 0.75, 1, e * 0.5); o.position.set(x - e * 0.12, 0.012, z - e * 0.14); this.s.add(o);
      }
    }));
  }

  logo() {
    const c = document.createElement('canvas'); c.width = 384; c.height = 420; const g = c.getContext('2d');
    g.fillStyle = '#48c4d2'; g.fillRect(0, 0, 384, 420);
    g.fillStyle = '#efe9e2'; g.fillRect(28, 8, 328, 182); g.fillStyle = '#d0202c'; g.fillRect(36, 16, 312, 104); g.fillStyle = '#1d3a86'; g.fillRect(36, 134, 312, 48);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '900 88px Arial, sans-serif'; g.fillText('ANDE', 192, 71);
    g.fillStyle = '#1c1f22'; g.font = '900 122px Arial, sans-serif'; g.fillText(NUM_MOVIL, 192, 258);
    g.font = '700 32px Arial, sans-serif'; g.fillText('USO OFICIAL', 192, 344); g.fillText('EXCLUSIVO', 192, 384);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
  }

  // número de móvil en el portón y porta escalera soldado a la caja, detrás de la cabina
  equiparMovil(m) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), negro = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.45, metalness: 0.3 }); let pintura = negro; m.traverse((o) => { if (o.material?.name === 'pintura') pintura = o.material; });
    const pon = (g, mat) => { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; m.add(o); return o; };
    // tubo doblado: tramos rectos con los codos redondeados
    const tubo = (pts, r, mat, codo = 0.13) => {
      const c = new THREE.CurvePath(); let a = pts[0];
      for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], k = Math.min(codo, p.distanceTo(pts[i - 1]) / 2, p.distanceTo(pts[i + 1]) / 2), e = p.clone().lerp(pts[i - 1], k / p.distanceTo(pts[i - 1])), s = p.clone().lerp(pts[i + 1], k / p.distanceTo(pts[i + 1])); c.add(new THREE.LineCurve3(a, e)); c.add(new THREE.QuadraticBezierCurve3(e, p, s)); a = s; }
      c.add(new THREE.LineCurve3(a, pts[pts.length - 1])); return pon(new THREE.TubeGeometry(c, 72, r, 12), mat);
    };
    const arco = (z, yb, yt, xb, xt) => [V(-xb, yb, z), V(-xt, yt, z), V(xt, yt, z), V(xb, yb, z)];
    tubo(arco(1.15, 1.14, 1.93, 0.85, 0.72), 0.024, pintura); // arco del porta escalera, del color del móvil
    tubo(arco(1.27, 1.14, 1.82, 0.85, 0.73), 0.036, negro);
    for (const x of [-1, 1]) {
      tubo([V(x * 0.755, 1.68, 1.27), V(x * 0.80, 1.60, 1.72), V(x * 0.85, 1.14, 1.95)], 0.030, negro);
      for (const [z, r] of [[1.15, 0.05], [1.27, 0.06], [1.95, 0.055]]) pon(new THREE.BoxGeometry(r * 1.9, 0.014, r * 2), negro).position.set(x * 0.85, 1.166, z); // placas soldadas al borde de la caja
      tubo([V(x * 0.50, 1.92, 1.15), V(x * 0.50, 2.11, 1.15), V(x * 0.50, 2.11, 1.04)], 0.015, negro, 0.03); // topes que sujetan la escalera
    }
    const c = document.createElement('canvas'); c.width = 512; c.height = 176; const g = c.getContext('2d'); g.font = '700 170px "Arial Narrow", Arial, "Liberation Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#15191b'; g.fillText(NUM_MOVIL, 256, 96, 490);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const n = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.1375), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 })); n.position.set(0.44, 0.985, 2.689); n.receiveShadow = true; m.add(n);
  }

  async vehiculos(paso) {
    const [movil, auto, suv, camion] = await Promise.all(['movil', 'auto', 'suv', 'camion'].map((n) => this.gl.loadAsync(`${BASE}${n}.glb`).then((g) => { paso(); return g.scene; })));
    const preparar = (o, color) => {
      const luces = { rojas: [], ambar: [] };
      o.traverse((x) => {
        if (!x.isMesh) return;
        x.castShadow = x.receiveShadow = true; x.material = x.material.clone(); const n = x.material.name;
        if (n === 'pintura') { const c = color ?? x.material.color; x.material = new THREE.MeshPhysicalMaterial({ name: n, color: c, roughness: 0.42, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.05 }); }
        if (n === 'vidrio') { x.material.roughness = 0.03; x.material.envMapIntensity = 1.2; }
        if (n === 'luz_roja') luces.rojas.push(x.material); if (n === 'luz_ambar') luces.ambar.push(x.material);
        if (n === 'logo') x.material.map = Object.assign(this.logo(), { flipY: false });
      });
      const s = new THREE.Mesh(SOMBRA.g, SOMBRA.m()); s.scale.set(2.7, 1, 6.2); s.position.y = 0.03; o.add(s);
      return luces;
    };
    // móvil de ANDE en la banquina, con las luces titilando
    this.movil = movil; this.balizas = preparar(movil); movil.position.set(-4.25, 0, -7.8); this.s.add(movil); this.equiparMovil(movil);
    const tm = document.createElement('canvas'); tm.width = tm.height = 64; const tg = tm.getContext('2d'), gr = tg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); tg.fillStyle = gr; tg.fillRect(0, 0, 64, 64);
    const halo = new THREE.CanvasTexture(tm); this.halo = halo;
    this.destellos = [];
    for (const [x, y, z, c] of [[-0.84, 0.92, 2.74, 0xff2a18], [0.84, 0.92, 2.74, 0xff2a18], [-0.86, 0.83, -2.5, 0xff9a20], [0.86, 0.83, -2.5, 0xff9a20]]) {
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); h.scale.setScalar(0.85); h.position.set(x, y, z); movil.add(h); this.destellos.push(h);
    }
    // tránsito
    const colores = [[auto, 0xb9bcc0], [suv, 0x2b2e33], [auto, 0x7a1518], [camion, 0xe8e8e4], [suv, 0xe9e9e6], [auto, 0x1d2c4a]];
    for (const [m, c] of colores) { const o = m.clone(true); preparar(o, new THREE.Color(c)); o.visible = false; this.s.add(o); this.transito.push({ o, libre: true, pesado: m === camion }); }
  }

  avanzar(dt, cam) {
    this.reloj.value += dt; this.domo.position.copy(cam);
    const on = (this.reloj.value * 1.5) % 1 < 0.55;
    if (this.balizas && on !== this.bOn) {
      this.bOn = on;
      for (const m of this.balizas.rojas) { m.emissive.setRGB(1, 0.03, 0.02); m.emissiveIntensity = on ? 5 : 0.05; }
      for (const m of this.balizas.ambar) { m.emissive.setRGB(1, 0.38, 0.02); m.emissiveIntensity = on ? 5 : 0.05; }
      for (const d of this.destellos) d.visible = on;
    }
    this.prox -= dt;
    if (this.prox <= 0) {
      this.prox = 14 + Math.random() * 20; // pasa un vehículo cada tanto
      const l = this.transito.filter((t) => t.libre);
      if (l.length) {
        const t = l[Math.floor(Math.random() * l.length)], cerca = Math.random() < 0.5;
        Object.assign(t, { libre: false, v: (cerca ? -1 : 1) * (17 + Math.random() * 6) });
        t.o.visible = true; t.o.rotation.y = cerca ? 0 : Math.PI; t.o.position.set(cerca ? -7.55 : -10.85, 0.02, cerca ? 210 : -210);
      }
    }
    let cercano = 1e9; this.pasa = null;
    for (const t of this.transito) if (!t.libre) {
      t.o.position.z += t.v * dt; const d = Math.hypot(t.o.position.x - cam.x, t.o.position.z - cam.z);
      if (d < cercano) { cercano = d; this.pasa = { d, acerca: -(t.o.position.z - cam.z) * t.v / d, x: t.o.position.x, z: t.o.position.z, pesado: t.pesado }; }
      if (Math.abs(t.o.position.z) > 215) { t.libre = true; t.o.visible = false; }
    }
  }
}

export const SOMBRA = {
  g: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), _m: null,
  m() {
    if (this._m) return this._m;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(10,8,4,.62)'); r.addColorStop(0.55, 'rgba(10,8,4,.38)'); r.addColorStop(1, 'rgba(10,8,4,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return (this._m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  },
};
