// El operador de redes: modelo, animaciones, cinemática inversa de brazos y piernas.
import * as THREE from 'three';
import { SOMBRA, cargador } from './mundo.js';
import { zEscalera, ESC, FRENTE, GAB } from './equipo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const a = V(), b = V(), c = V(), t1 = V(), t2 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
const suave = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const PIE_ARRIBA = 3.20;                    // altura de los pies al operar el tablero
export const OJO = V(0, GAB.y + 0.60, FRENTE + 0.52); // posición de los ojos frente al panel

// Textura fina que aparece al acercarse: hilos de la tela, sarga del vaquero y poros de la piel
const cargarTex = new THREE.TextureLoader(), finas = {};
function fina(n, rep = false) { const t = finas[n] ??= cargarTex.load(new URL(`../assets/${n}.jpg`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; void rep; return t; }
function conDetalle(m, o) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { finaA: { value: fina(o.tela) }, finaB: { value: fina(o.jean || o.tela) } });
    const mez = o.jean ? 'mix(texture2D(finaA, vMapUv * F1), texture2D(finaB, vMapUv * F2), esJean)' : 'texture2D(finaA, vMapUv * F1)';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D finaA, finaB; vec4 fino;\n#define F1 ${o.rep.toFixed(1)}\n#define F2 ${(o.rep2 || o.rep).toFixed(1)}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\nfloat esJean = smoothstep(0.0, 0.03, diffuseColor.b - diffuseColor.r); fino = ${mez}; ${o.piel ? 'float ojo = step(0.83, vMapUv.y) * step(0.17, vMapUv.x) * step(vMapUv.x, 0.36); fino = mix(fino, vec4(0.5, 0.5, 0.6, 1.0), ojo);' : ''} diffuseColor.rgb *= 1.0 + (fino.b - ${o.piel ? '0.6' : '0.5'}) * ${o.color.toFixed(2)};`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal = normalize(normal + tbn * vec3((fino.xy - 0.5) * ${o.relieve.toFixed(2)}, 0.0));`);
    // piel: la luz se filtra y enrojece el borde de la sombra
    if (o.piel) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        float nl = dot(normal, directionalLights[0].direction), borde = smoothstep(-0.30, 0.08, nl) * (1.0 - smoothstep(0.08, 0.50, nl)) * (1.0 - ojo);
        reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * vec3(0.060, 0.016, 0.008) * borde;
      #endif`);
  };
  m.customProgramCacheKey = () => JSON.stringify(o); m.needsUpdate = true;
}

export class Operador {
  constructor(scene, archivo = 'operador') {
    this.archivo = archivo; this.s = scene; this.g = new THREE.Group(); scene.add(this.g);
    this.modo = 'suelo'; this.alt = 0; this.vel = 0; this.primera = false;
    this.mano = { R: { w: 0, p: V(), tipo: 'dedo' }, L: { w: 0, p: V(), tipo: 'agarre' } };
    this.objetivo = null; this.epp = {};
  }

  async cargar() {
    const g = await cargador().loadAsync(new URL(`../assets/${this.archivo}.glb`, import.meta.url).href);
    this.mod = g.scene; this.g.add(g.scene); this.h = {}; this.p = {};
    g.scene.traverse((o) => {
      if (o.isBone) { this.h[o.name.replace(/^Bip01[_ ]?/, '').replace(/[_ ]/g, '')] = o; }
      if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const n = o.material.name; this.p[n] = o; }
    });
    const M = (n) => this.p[n].material;
    for (const n of ['ropa', 'cara', 'manos', 'zapatos', 'casco']) { const m = M(n); m.metalness = 0; for (const t of [m.map, m.normalMap]) if (t) { t.anisotropy = 12; } }
    conDetalle(M('ropa'), { tela: 'fino_tela', jean: 'fino_jean', rep: 62, rep2: 54, color: 0.34, relieve: 0.75 });
    conDetalle(M('cara'), { tela: 'fino_piel', rep: 13, color: 0.10, relieve: 0.30, piel: true });
    const gu = M('guantes'), cuero = (n) => { const t = cargarTex.load(new URL(`../assets/${n}.jpg`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 16); t.anisotropy = 8; return t; };
    gu.map = cuero('guante'); gu.map.colorSpace = THREE.SRGBColorSpace; gu.normalMap = cuero('guante_n'); gu.normalScale.set(0.45, 0.45); gu.roughness = 0.72; gu.needsUpdate = true;
    M('ropa').roughness = 0.95; M('ropa').envMapIntensity = 0.75; M('cara').roughness = 1; { const r = cargarTex.load(new URL(`../assets/cara_${this.archivo === 'operador' ? 'C' : 'A'}_r.jpg`, import.meta.url).href); r.flipY = false; M('cara').roughnessMap = r; } M('cara').envMapIntensity = 0.85; M('casco').roughness = 0.32;
    this.zapNormal = M('zapatos'); this.zapElec = this.zapNormal.clone(); this.zapElec.color.set(0x3a3a3c); this.zapElec.roughness = 0.42;
    this.mix = new THREE.AnimationMixer(g.scene); this.an = {};
    for (const cl of g.animations) { if (cl.name === 'walk') cl.tracks = cl.tracks.filter((t) => t.name.endsWith('quaternion') || /Pelvis/.test(t.name)); this.an[cl.name] = this.mix.clipAction(cl); }
    // la caminata no debe desplazar el cuerpo: se fija la pelvis en el plano horizontal
    const w = g.animations.find((x) => x.name === 'walk'), pt = w.tracks.find((t) => /Pelvis\.position/.test(t.name));
    if (pt) { const v = pt.values, n = v.length / 3, rng = [0, 1, 2].map((k) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, v[i * 3 + k]); hi = Math.max(hi, v[i * 3 + k]); } return hi - lo; }), e = rng.indexOf(Math.max(...rng)), v0 = v[e], v1 = v[(n - 1) * 3 + e]; for (let i = 0; i < n; i++) v[i * 3 + e] -= v0 + (v1 - v0) * i / (n - 1) - 0; for (let i = 0; i < n; i++) v[i * 3 + e] += this.h.Pelvis.position.getComponent(e); this.pasoLargo = Math.abs(v1 - v0); }
    this.an.idle.play(); this.an.walk.play(); this.an.walk.weight = 0;
    this.huesos = Object.values(this.h); this.pose = this.huesos.map((h) => [h.quaternion.clone(), h.position.clone()]);
    this.accesorios(); this.rostro = { t: 2 + Math.random() * 3, p: 0, mx: 0, my: 0, tm: 1, habla: 0, boca: 0 };
    const o = this.sombra = new THREE.Mesh(SOMBRA.g, SOMBRA.m()); o.scale.set(1.1, 1, 1.1); o.position.y = 0.035; this.s.add(o);
    this.g.updateMatrixWorld(true);
    this.lim = {}; for (const l of 'LR') { this.lim[l] = { arm: this.largo(l + 'UpperArm', l + 'Forearm', l + 'Hand'), leg: this.largo(l + 'Thigh', l + 'Calf', l + 'Foot') }; }
  }
  largo(x, y, z) { const f = (n) => this.h[n].getWorldPosition(V()); const A = f(x), B = f(y), C2 = f(z); return [A.distanceTo(B), B.distanceTo(C2)]; }

  accesorios() {
    const cab = this.h.Head; this.g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(cab.matrixWorld).invert();
    const caja = new THREE.Box3().setFromObject(this.p.cara, true), cs = new THREE.Box3().setFromObject(this.p.casco, true);
    this.ojoRest = V(0, caja.max.y - 0.115, caja.max.z - 0.03); // altura de ojos aproximada
    // logo del casco
    const tx = cargarTex.load(new URL('../assets/logo_ande.jpg', import.meta.url).href); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const rayo = new THREE.Raycaster(); const pg = new THREE.PlaneGeometry(0.062, 0.038, 8, 6), cz = (cs.min.z + cs.max.z) / 2, cy = cs.min.y + (cs.max.y - cs.min.y) * 0.56, pos = pg.attributes.position;
    const esq = this.p.casco; esq.skeleton?.update();
    for (let i = 0; i < pos.count; i++) { rayo.set(V((cs.min.x + cs.max.x) / 2 + pos.getX(i), cy + pos.getY(i), cs.max.z + 0.2), V(0, 0, -1)); const r = rayo.intersectObject(esq, false)[0]; pos.setXYZ(i, (cs.min.x + cs.max.x) / 2 + pos.getX(i), cy + pos.getY(i), (r ? r.point.z : cz + 0.12) + 0.003); }
    pg.computeVertexNormals(); pg.applyMatrix4(inv); this.logoCasco = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.4, side: THREE.DoubleSide })); cab.add(this.logoCasco);
    // lentes de seguridad
    const L = this.lentes = new THREE.Group(), ey = this.ojoRest.y, vid = new THREE.MeshPhysicalMaterial({ color: 0x1a1d20, roughness: 0.06, transparent: true, opacity: 0.86, clearcoat: 1, envMapIntensity: 1.3 }), arm = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.4 });
    const cx = (caja.min.x + caja.max.x) / 2, zf = caja.max.z - 0.018;
    const g1 = new THREE.CylinderGeometry(0.0765, 0.0745, 0.040, 40, 1, true, -1.0, 2.0), gp = g1.attributes.position;
    for (let i = 0; i < gp.count; i++) { const an = Math.atan2(gp.getX(i), gp.getZ(i)), ab = Math.abs(an); if (gp.getY(i) < 0) gp.setY(i, -0.020 + 0.017 * Math.exp(-((an / 0.13) ** 2)) + 0.022 * Math.max(0, (ab - 0.62) / 0.38) ** 2); else gp.setY(i, 0.018 - 0.004 * ab * ab); }
    g1.computeVertexNormals(); const v1 = new THREE.Mesh(g1, Object.assign(vid, { side: THREE.DoubleSide })); v1.position.set(cx, ey, zf - 0.074); L.add(v1);
    const br = new THREE.Mesh(new THREE.TorusGeometry(0.0785, 0.0025, 8, 30, 2.1), arm); br.rotation.set(Math.PI / 2, 0, Math.PI / 2 - 1.05); br.position.set(cx, ey + 0.0165, zf - 0.0755); L.add(br);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.008, 0.10), arm); p.position.set(cx + s * 0.070, ey + 0.012, zf - 0.082); p.rotation.y = s * 0.05; L.add(p); }
    L.applyMatrix4(inv); cab.add(L);
    // radio en el cinturón
    const pel = this.h.Pelvis, ip = new THREE.Matrix4().copy(pel.matrixWorld).invert(), R = this.radio = new THREE.Group(); const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.034), arm), r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.0065, 0.12, 12), arm); r2.position.set(0.016, 0.118, 0); R.add(r1, r2);
    const rc = document.createElement('canvas'); rc.width = 220; rc.height = 480; const rg = rc.getContext('2d'); rg.fillStyle = '#17181a'; rg.fillRect(0, 0, 220, 480); rg.fillStyle = '#060607'; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { rg.beginPath(); rg.arc(30 + i * 20, 34 + j * 15, 4.5, 0, 7); rg.fill(); }
    rg.fillStyle = '#8fae7a'; rg.fillRect(34, 186, 152, 66); rg.fillStyle = '#1b2417'; rg.font = '700 30px Arial'; rg.fillText('CANAL 3', 46, 229); rg.font = '700 24px Arial'; rg.textAlign = 'center'; '123456789*0#'.split('').forEach((q, i) => { const X = 32 + (i % 3) * 56, Y = 276 + Math.floor(i / 3) * 46; rg.fillStyle = '#33363a'; rg.fillRect(X, Y, 46, 34); rg.fillStyle = '#d8dadc'; rg.fillText(q, X + 23, Y + 26); });
    const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace; rt.anisotropy = 8; const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.050, 0.110), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.55 })); fr.position.z = 0.0174; const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.007, 0.014, 16), arm); pe.position.set(-0.014, 0.067, 0); R.add(fr, pe);
    // barbijo del casco: cinta que baja por delante de las orejas y pasa bajo el mentón
    const pc = [], cxB = (caja.min.x + caja.max.x) / 2, cyB = this.ojoRest.y - 0.005, zS = (cs.min.z + cs.max.z) / 2 + 0.012; this.p.cara.skeleton?.update();
    for (let i = 0; i <= 26; i++) { // la punta se apoya bajo el mentón, más adelante que las orejas
      const an = Math.PI * i / 26, dx = Math.cos(an), k = Math.sin(an), z = zS + 0.074 * k ** 1.6; rayo.set(V(cxB + dx * 0.3, cyB + 0.05 - k * 0.42, z), V(-dx * 0.3, k * 0.36, 0).normalize()); const q = rayo.intersectObject(this.p.cara, false)[0]; if (q) pc.push(q.point.clone().add(V(dx * 0.004, -k * 0.004, 0)));
    }
    this.barbijo = new THREE.Group(); if (pc.length > 8) {
      const cb = new THREE.CatmullRomCurve3(pc), N = 60, vs = [], ix = []; for (let i = 0; i <= N; i++) { const q = cb.getPoint(i / N); vs.push(q.x, q.y, q.z - 0.0075, q.x, q.y, q.z + 0.0075); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
      const gb = new THREE.BufferGeometry(); gb.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); gb.setIndex(ix); gb.computeVertexNormals(); this.barbijo.add(new THREE.Mesh(gb, new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.85, side: THREE.DoubleSide })));
    } this.barbijo.applyMatrix4(inv); cab.add(this.barbijo); this.barbijo.traverse((q) => { q.castShadow = true; });
    R.position.set(-0.175, this.p.cinturon ? new THREE.Box3().setFromObject(this.p.cinturon, true).max.y - 0.03 : 1, 0.075); R.rotation.y = -0.9; R.applyMatrix4(ip); pel.add(R); this.radioFunda = [R.position.clone(), R.quaternion.clone(), R.scale.clone()]; this.usaRadio = { meta: 0, k: 0 };
    // llavero con la llave del candado, del lado izquierdo del cinturón
    const Q = this.llavero = new THREE.Group(), lat = new THREE.MeshStandardMaterial({ color: 0xd9b45a, metalness: 0.9, roughness: 0.3 }), ace = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.9, roughness: 0.3 }), aro = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0018, 8, 24), ace); Q.add(aro);
    [[-0.22, lat], [0.10, ace], [0.36, lat]].forEach(([g, m], i) => { const k = new THREE.Group(); k.rotation.z = g; const o = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0032, 8, 18), m), v = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.034, 0.002), m); o.position.y = -0.024; v.position.y = -0.049; k.add(o, v); k.position.z = (i - 1) * 0.004; Q.add(k); });
    Q.position.set(0.128, this.p.cinturon ? new THREE.Box3().setFromObject(this.p.cinturon, true).min.y - 0.006 : 0.95, 0.118); Q.rotation.y = 0.6; Q.applyMatrix4(ip); pel.add(Q); Q.traverse((o) => { o.castShadow = true; });
    for (const x of [this.logoCasco, ...L.children, r1, r2]) x.castShadow = true;
    // correa de posicionamiento alrededor del poste
    const cu = new THREE.CatmullRomCurve3([V(-0.17, 0, 0.62), V(-0.24, 0.02, 0.2), V(-0.23, 0.03, -0.13), V(0, 0.03, -0.19), V(0.23, 0.03, -0.13), V(0.24, 0.02, 0.2), V(0.17, 0, 0.62)]);
    this.correa = new THREE.Mesh(new THREE.TubeGeometry(cu, 50, 0.011, 6), new THREE.MeshStandardMaterial({ color: 0xe0b52a, roughness: 0.8 })); this.correa.castShadow = true; this.correa.position.y = PIE_ARRIBA + 1.035; this.correa.visible = false; this.s.add(this.correa);
  }

  equipar(e) { // muestra u oculta cada elemento de protección
    Object.assign(this.epp, e); this.vestir();
  }
  vestir() {
    const e = this.epp, P = this.p, f = this.primera;
    P.cara.visible = !f; P.casco.visible = !!e.casco && !f; this.logoCasco.visible = this.barbijo.visible = P.casco.visible; this.lentes.visible = !!e.lentes && !f;
    P.guantes.visible = !!e.guantes; P.manos.visible = !e.guantes; P.cinturon.visible = P.cinta.visible = !!e.cinturon; this.radio.visible = !!e.radio; this.llavero.visible = !!e.llave; P.zapatos.material = e.zapaton ? this.zapElec : this.zapNormal;
  }

  // gira un hueso para que apunte del punto A hacia B
  girarMundo(h, q) { h.parent.getWorldQuaternion(q1).invert(); h.getWorldQuaternion(q2).premultiply(q); h.quaternion.copy(q1.multiply(q2)); h.updateMatrixWorld(true); }
  dosHuesos(n1, n2, n3, obj, polo) {
    const h1 = this.h[n1], h2 = this.h[n2], h3 = this.h[n3]; h1.getWorldPosition(a); h2.getWorldPosition(b); h3.getWorldPosition(c);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = t1.copy(obj).sub(a), D = Math.min(d.length(), (l1 + l2) * 0.999); d.normalize();
    const ca = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), sa = Math.sqrt(Math.max(0, 1 - ca * ca)); t2.copy(polo).addScaledVector(d, -polo.dot(d)).normalize();
    const cod = a.clone().addScaledVector(d, ca * l1).addScaledVector(t2, sa * l1), fin = a.clone().addScaledVector(d, D);
    this.girarMundo(h1, new THREE.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(), cod.clone().sub(a).normalize()));
    h2.getWorldPosition(b); h3.getWorldPosition(c); this.girarMundo(h2, new THREE.Quaternion().setFromUnitVectors(c.sub(b).normalize(), fin.sub(b).normalize()));
  }
  // orienta la mano: "ade" es hacia dónde van los dedos, "dorso" hacia dónde mira el dorso
  orientar(l, ade, dorso) {
    const H = this.h, h = H[l + 'Hand'], P = (n) => H[l + n].getWorldPosition(V()); const o = P('Hand'), f = P('Finger2').sub(o).normalize(), lat = P('Finger1').sub(P('Finger4')).normalize(), nor = f.clone().cross(lat).normalize(); if (l === 'L') nor.negate();
    const x0 = nor.clone().cross(f).normalize(); m1.makeBasis(x0, nor.clone().addScaledVector(f, -nor.dot(f)).normalize(), f); const n1 = dorso.clone().addScaledVector(ade, -dorso.dot(ade)).normalize(), x1 = n1.clone().cross(ade).normalize(); m2.makeBasis(x1, n1, ade);
    this.girarMundo(h, new THREE.Quaternion().setFromRotationMatrix(m2.multiply(m1.transpose())));
  }
  cerrarDedos(l, cur) { // cur: {1:[..],2..} ángulo por falange
    const H = this.h, lat = H[l + 'Finger1'].getWorldPosition(V()).sub(H[l + 'Finger4'].getWorldPosition(V())).normalize(), s = l === 'R' ? 1 : -1;
    for (const d in cur) for (const [i, k] of ['', '1', '2'].entries()) { const h = H[`${l}Finger${d}${k}`]; if (h) this.girarMundo(h, new THREE.Quaternion().setFromAxisAngle(lat, s * cur[d][i])); }
  }
  punta(l) { const H = this.h, x = H[l + 'Finger12'].getWorldPosition(V()), y = H[l + 'Finger11'].getWorldPosition(V()); return x.addScaledVector(x.clone().sub(y).normalize(), 0.026); }

  estirar(l, p, tipo = 'dedo') { const m = this.mano[l]; m.p.copy(p); m.tipo = tipo; m.meta = 1; }
  soltar(l) { this.mano[l].meta = 0; }

  avanzar(dt) {
    // restaurar la pose de la animación antes de mezclar (la IK la modificó en el cuadro anterior)
    this.huesos.forEach((h, i) => { h.quaternion.copy(this.pose[i][0]); h.position.copy(this.pose[i][1]); });
    const w = this.modo === 'suelo' ? Math.min(1, this.vel / 1.2) : 0; this.an.walk.setEffectiveWeight(w); this.an.idle.setEffectiveWeight(1 - w); this.an.walk.timeScale = Math.max(0.6, this.vel / 1.35);
    this.mix.update(dt); this.huesos.forEach((h, i) => { this.pose[i][0].copy(h.quaternion); this.pose[i][1].copy(h.position); });
    for (const l of 'LR') { const m = this.mano[l]; m.w += ((m.meta || 0) - m.w) * Math.min(1, dt * 9); if (Math.abs(m.w - (m.meta || 0)) < 0.004) m.w = m.meta || 0; }

    this.g.updateMatrixWorld(true); this.gesto(dt);
    const G = this.g; this.sombra.visible = this.alt < 0.5;
    if (this.modo === 'suelo') { this.sombra.position.set(G.position.x, 0.035, G.position.z); G.updateMatrixWorld(true); }
    else {
      const y = this.alt, arriba = suave((y - PIE_ARRIBA + 0.35) / 0.35), z = zEscalera(y) + 0.30 + arriba * 0.05;
      G.position.set(0, y, z); G.rotation.set(0, Math.PI, 0); G.updateMatrixWorld(true);
      // tronco inclinado hacia la escalera o sostenido por la correa
      this.girarMundo(this.h.Spine, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.10 * (1 - arriba) + 0.05 * arriba));
      if (arriba > 0.5) this.girarMundo(this.h.Head, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.04));
      const pel = (l, s, fase) => { // pies de escalón en escalón
        const u = y / (2 * ESC.paso) + fase, f = Math.floor(u), k = suave((u - f - 0.35) / 0.5), hh = Math.max(0, (f + k - fase) * 2 * ESC.paso), alza = Math.sin(Math.PI * k) * 0.06, H = Math.max(0.0, hh);
        const pie = V(s * 0.095, H + 0.115 + alza, zEscalera(H) + 0.115 + alza * 0.8); this.dosHuesos(l + 'Thigh', l + 'Calf', l + 'Foot', pie, V(s * 0.35, 0.1, -1));
        const F = this.h[l + 'Foot'], T = this.h[l + 'Toe0'], d = T.getWorldPosition(V()).sub(F.getWorldPosition(V())).normalize(); this.girarMundo(F, new THREE.Quaternion().setFromUnitVectors(d, V(s * 0.12, -0.42, -1).normalize()));
      };
      if (arriba > 0.98) { for (const [l, s] of [['L', -1], ['R', 1]]) { const H = Math.round(PIE_ARRIBA / ESC.paso) * ESC.paso; const pie = V(s * 0.10, H + 0.115, zEscalera(H) + 0.10); this.dosHuesos(l + 'Thigh', l + 'Calf', l + 'Foot', pie, V(s * 0.25, 0, -1)); const F = this.h[l + 'Foot'], T = this.h[l + 'Toe0'], d = T.getWorldPosition(V()).sub(F.getWorldPosition(V())).normalize(); this.girarMundo(F, new THREE.Quaternion().setFromUnitVectors(d, V(s * 0.12, -0.42, -1).normalize())); } }
      else { pel('L', -1, 0); pel('R', 1, 0.5); }
      for (const [l, s, fase] of [['L', -1, 0.5], ['R', 1, 0]]) {
        const u = y / (2 * ESC.paso) + fase, f = Math.floor(u), k = suave((u - f - 0.35) / 0.5); let hh = (f + k - fase) * 2 * ESC.paso + 1.22; hh = Math.min(hh, 3.95);
        const alza = Math.sin(Math.PI * k) * 0.07 * (1 - arriba), ag = V(s * 0.215, hh, zEscalera(hh) + 0.055 + alza);
        this.mano[l].rep = ag; this.mano[l].repPose = 'escalera';
      }
    }
    // brazos
    for (const [l, s] of [['L', -1], ['R', 1]]) {
      const m = this.mano[l], sube = this.modo !== 'suelo'; if (!sube && m.w <= 0) continue;
      const muneca = this.h[l + 'Hand'].getWorldPosition(V()), rep = sube ? m.rep : muneca, w = suave(m.w);
      const polo = this.primera && m.w > 0.3 ? V(s * 0.75, -1, 0.15) : V(s * 0.55, -1, 0.45), dedo = m.tipo === 'dedo';
      const fwd = G.getWorldDirection(V());
      const ade = sube ? (dedo ? V(-s * 0.22, 0.62, -1) : V(-s * 0.1, 0.55, -1)) : fwd.clone().add(V(0, m.tipo === 'pertiga' ? 0.2 : 0.3, 0)); ade.normalize();
      const dorso = m.tipo === 'pertiga' ? V(s, 0, 0).applyQuaternion(G.quaternion).negate().multiplyScalar(-1) : dedo ? V(s * 0.35, 0.8, 0.6) : V(s * 0.8, 0.5, 0.3);
      let obj = m.p.clone(); const meta = V();
      if (w < 1) { const pr = this.h[l + 'Hand'].quaternion.clone(); void pr; }
      if (w <= 0) { this.dosHuesos(l + 'UpperArm', l + 'Forearm', l + 'Hand', rep, polo); this.orientar(l, V(-s * 0.25, 0.75, -0.75).normalize(), V(s * 0.4, 0.4, 0.8)); this.agarre(l, 1); continue; }
      // primera pasada con la mano retrasada; después se corrige con la posición real de la yema
      meta.copy(obj).addScaledVector(ade, dedo ? -0.17 : -0.075); const mez = new THREE.Vector3();
      for (let i = 0; i < 3; i++) {
        mez.lerpVectors(rep, meta, w); if (w < 1) mez.z += Math.sin(Math.PI * w) * 0.05;
        this.dosHuesos(l + 'UpperArm', l + 'Forearm', l + 'Hand', mez, polo); this.orientar(l, w < 1 && sube ? V(-s * 0.25, 0.75, -0.75).lerp(ade, w).normalize() : ade, dorso);
        if (dedo && i < 2 && m.w > 0.5) { if (i === 0) this.dedoIndice(l); meta.add(obj.clone().sub(this.punta(l))); }
      }
      if (!dedo) this.agarre(l, 1);
    }
    this.moverRadio(dt);
  }
  // toma la radio del cinturón con la mano derecha, la lleva a la boca y después la vuelve a guardar
  tomarRadio() { if (this.epp.radio && this.modo === 'suelo') this.usaRadio.meta = 1; }
  guardarRadio(ya) { this.usaRadio.meta = 0; if (ya) this.usaRadio.k = 0; }
  moverRadio(dt) {
    const u = this.usaRadio, R = this.radio, l = 'R', H = this.h; if (this.modo !== 'suelo') this.guardarRadio(true);
    u.k = u.meta ? Math.min(1, u.k + dt / 1.0) : Math.max(0, u.k - dt / 1.1);
    [R.position, R.quaternion, R.scale].forEach((x, i) => x.copy(this.radioFunda[i])); if (u.k <= 0) return; R.updateWorldMatrix(true, false);
    const G = this.g.quaternion, W = (x, y, z) => V(-x, y, z).applyQuaternion(G), A = 0.38, i = suave(u.k / A), s = suave((u.k - A) / (1 - A)); // W: x derecha, y arriba, z adelante
    const cin = R.getWorldPosition(V()), qc = R.getWorldQuaternion(new THREE.Quaternion());
    // en la boca: el frente mira a la cara y la antena queda inclinada hacia afuera
    const arr = W(0.42, 0.86, 0.30).normalize(), fr = W(-0.10, 0, -1); fr.addScaledVector(arr, -fr.dot(arr)).normalize(); const qb = new THREE.Quaternion().setFromRotationMatrix(m1.makeBasis(arr.clone().cross(fr), arr, fr));
    const boca = this.ojos().add(W(0.012, -0.075, 0.065)).addScaledVector(arr, -0.035), pos = cin.clone().lerp(boca, s).add(W(0.05, 0, 0.13).multiplyScalar(Math.sin(Math.PI * s))), q = qc.clone().slerp(qb, s);
    const ade = W(0.05, -0.9, 0.35).lerp(W(-0.45, 0.82, 0.30), s).normalize(), dorso = W(1, 0, 0.1).lerp(W(0.72, 0.1, 0.65), s).normalize();
    const mun = pos.clone().addScaledVector(dorso, 0.042).addScaledVector(ade, -0.095), rep = H[l + 'Hand'].getWorldPosition(V()), qm = H[l + 'Hand'].getWorldQuaternion(new THREE.Quaternion());
    this.dosHuesos(l + 'UpperArm', l + 'Forearm', l + 'Hand', rep.lerp(mun, i), W(0.55, -1, -0.25)); this.orientar(l, ade, dorso);
    if (i < 1) { const qf = H[l + 'Hand'].getWorldQuaternion(new THREE.Quaternion()); H[l + 'Hand'].parent.getWorldQuaternion(q1).invert(); H[l + 'Hand'].quaternion.copy(q1.multiply(qm.slerp(qf, i))); H[l + 'Hand'].updateMatrixWorld(true); }
    this.agarre(l, 0.72 * i); if (s <= 0) return;
    const p = R.parent; p.updateWorldMatrix(true, false); R.position.copy(p.worldToLocal(pos)); R.quaternion.copy(p.getWorldQuaternion(q1).invert()).multiply(q);
  }
  // parpadeo, mirada y boca al hablar
  hablar(s) { this.rostro.habla = s; }
  gesto(dt) {
    const r = this.rostro, H = this.h; if (this.primera || !H.LEyeBlinkTop) return; r.t -= dt; if (r.t < 0) { r.t = Math.random() < 0.15 ? 0.32 : 2 + Math.random() * 4; r.p = 1; } r.p = Math.max(0, r.p - dt * 5.5);
    const cierre = Math.sin(Math.PI * Math.min(1, r.p)), der = V(1, 0, 0).applyQuaternion(this.g.quaternion), arr = V(0, 1, 0), gira = (n, eje, a) => { if (H[n] && Math.abs(a) > 1e-4) this.girarMundo(H[n], new THREE.Quaternion().setFromAxisAngle(eje, a)); };
    const ade = this.g.getWorldDirection(V()), corre = (n, y, z) => { const h = H[n]; if (!h) return; h.parent.getWorldQuaternion(q1).invert(); h.parent.getWorldScale(t1); h.position.add(V(0, y, 0).addScaledVector(ade, z).applyQuaternion(q1).divide(t1)); h.updateMatrixWorld(true); };
    r.tm -= dt; if (r.tm < 0) { r.tm = 0.5 + Math.random() * 2.2; r.mx = (Math.random() - 0.5) * 0.24; r.my = (Math.random() - 0.5) * 0.12; }
    for (const l of 'LR') { corre(l + 'EyeBlinkTop', -0.0012 - cierre * 0.0105, cierre * 0.001); corre(l + 'EyeBlinkBottom', 0.0004 + cierre * 0.0016, 0); corre(l + 'MouthCorner', 0.0016, 0); corre(l + 'Cheek', 0.0008, 0); gira(l + 'Eye', arr, r.mx); gira(l + 'Eye', der, r.my); }
    r.habla = Math.max(0, r.habla - dt); r.f = (r.f || 0) + dt; const ab = r.habla > 0 ? (0.45 + 0.55 * Math.sin(r.f * 21) * Math.sin(r.f * 7.3 + 1)) * 0.13 : 0; r.boca += (ab - r.boca) * Math.min(1, dt * 22); gira('MJaw', der, r.boca);
  }
  // gira la cabeza hacia un punto, dentro de lo que permite el cuello
  mirarA(p, k = 1) {
    const adel = this.g.getWorldDirection(V()), d = p.clone().sub(this.ojos()).normalize(), ang = adel.angleTo(d); if (ang < 0.01 || k <= 0) return;
    const eje = adel.clone().cross(d).normalize(), giro = Math.min(ang, 1.0) * k; for (const n of ['Neck', 'Head']) if (this.h[n]) this.girarMundo(this.h[n], new THREE.Quaternion().setFromAxisAngle(eje, giro / 2));
  }
  dedoIndice(l) { this.cerrarDedos(l, { 2: [1.05, 1.35, 0.8], 3: [1.15, 1.35, 0.8], 4: [1.2, 1.3, 0.8], 0: [0.35, 0.5, 0.4], 1: [0.10, 0.06, 0.03] }); }
  agarre(l, k) { this.cerrarDedos(l, { 1: [0.7 * k, 1.1 * k, 0.6 * k], 2: [0.8 * k, 1.1 * k, 0.6 * k], 3: [0.85 * k, 1.1 * k, 0.6 * k], 4: [0.9 * k, 1.1 * k, 0.6 * k], 0: [0.2, 0.35, 0.3] }); }

  ojos() { // posición de los ojos según la cabeza, para la vista en primera persona
    return this.h.Head.getWorldPosition(V()).add(V(0, 0.105, 0)).addScaledVector(this.g.getWorldDirection(V()), 0.10);
  }
}
