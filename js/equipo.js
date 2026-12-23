// Poste, reconectador, gabinete RC5_4 con su panel, escalera, conos y pértiga.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SOMBRA } from './mundo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);

// ----- medidas principales (metros)
export const GAB = { w: 0.52, h: 0.86, d: 0.30, y: 4.36, z: 0.24 };          // y = base del gabinete, z = cara trasera
export const FRENTE = GAB.z + GAB.d - 0.045;                                 // plano de la puerta interna
export const CPM = { w: 0.215, h: 0.268, x: 0.0, y: GAB.y + 0.605 };         // centro del panel
export const TANQUE = { y: 7.55, z: -0.98 };
export const ESC = { zPie: 2.05, zTope: 0.21, tope: 4.26, paso: 0.305 };      // escalera
export const NUMERO = '41576';
export const zEscalera = (y) => ESC.zPie + (ESC.zTope - ESC.zPie) * (y / ESC.tope);

// Coordenadas tomadas de la foto del panel (684 x 853 px útiles)
const FX = 684, FY = 853;
export const BOTONES = {
  malf: [59, 115, 27, 'MALF', 'v'], event: [203, 115, 27, 'EVENT', 'v'], modo: [347, 115, 27, 'MODO', 'v'], cerrar: [491, 115, 27, 'I', 'r'], abrir: [637, 115, 27, 'O', 'v'],
  onoff: [181, 400, 25, 'ON|OFF', 'g'], contraste: [181, 482, 25, '◐', 'g'], esc: [511, 400, 25, 'ESC', 'g'], enter: [511, 482, 25, 'ENTER', 'g'],
  prot: [185, 565, 24, 'PROT', 'g'], ef: [185, 641, 24, 'EF', 'g'], sef: [185, 716, 24, 'SEF', 'g'],
  ar: [506, 565, 24, 'AR', 'g'], hl: [506, 641, 24, 'HL', 'g'], abr: [506, 716, 19, 'ABR', 'g'], grp: [506, 791, 24, 'GRP', 'g'],
};
const NAV = [346, 443];
const LUCES = {
  malf: [42, 71, 'r'], alarma: [71, 71, 'r'], bloqueo: [186, 72, 'r'], protact: [215, 72, 'r'], local: [332, 73, 'a'], remoto: [361, 73, 'a'], cerrado: [492, 73, 'r'], abierto: [639, 73, 'v'],
  prot1: [159, 534, 'a'], prot0: [208, 534, 'a'], ef1: [161, 611, 'a'], ef0: [210, 611, 'a'], sef1: [162, 687, 'a'], sef0: [211, 687, 'a'],
  ar1: [483, 536, 'a'], ar0: [531, 536, 'a'], hl1: [483, 614, 'r'], hl0: [531, 614, 'v'], abr1: [481, 690, 'a'], abr0: [528, 690, 'a'],
  g1: [470, 756, 'a'], g2: [492, 756, 'a'], g3: [514, 756, 'a'], g4: [536, 756, 'a'],
};
const TINTA = { r: 0xff2a20, a: 0xffc414, v: 0x35ff22 };
export const aPanel = (px, py) => [(px / FX - 0.5) * CPM.w, (0.5 - py / FY) * CPM.h];

function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// proyección de texturas por cajas, en metros
function uvCaja(g, k = 1) {
  g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i));
    const [s, t] = a > b && a > c ? [p.getZ(i), p.getY(i)] : b > c ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
    u[i * 2] = s * k; u[i * 2 + 1] = t * k;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
}

export class Equipo {
  constructor(scene, mundo, control) {
    this.s = scene; this.m = mundo; this.c = control;
    this.tocables = []; this.anim = { puerta: 0, gancho: 0, usb: 0, cable: 0, tm: { ca1: 0, ca2: 0, bat: 0 }, ind: 1, escalera: 0 };
    this.materiales(); this.poste(); this.cruceta(); this.reconectador(); this.trafo(); this.cables(); this.gabinete(); this.escalera(); this.senales(); this.pertiga(); this.notebook();
  }

  materiales() {
    const t = (n, c = true) => this.m.tex(n, null, c), S = (o) => new THREE.MeshStandardMaterial(o);
    const pin = t('pintura_n.jpg', false); pin.repeat.set(7, 7);
    this.M = {
      hormigon: S({ map: t('hormigon.jpg'), normalMap: t('hormigon_n.jpg', false), roughness: 0.93, color: 0xf1ece2 }),
      galva: S({ map: t('galva.jpg'), metalness: 0.25, roughness: 0.55, color: 0xe6eaec }),
      tanque: S({ color: 0xa9adaa, roughness: 0.55, metalness: 0.15 }),
      gab: S({ color: 0xaeafa6, roughness: 0.55, normalMap: pin, normalScale: new THREE.Vector2(0.55, 0.55) }),
      negro: S({ color: 0x17181a, roughness: 0.6 }), goma: S({ color: 0x0e0f10, roughness: 0.85 }), cable: S({ color: 0x121315, roughness: 0.55 }),
      silicona: S({ color: 0x8d9398, roughness: 0.6 }), porcelana: S({ color: 0x9a9fa3, roughness: 0.35 }), epoxi: S({ color: 0x33363a, roughness: 0.6 }), descargador: S({ color: 0x191b1f, roughness: 0.55 }),
      acero: S({ color: 0xc9ccce, metalness: 1, roughness: 0.28 }), cobre: S({ color: 0xa8643c, metalness: 0.9, roughness: 0.4 }), alu: S({ color: 0xbfc3c6, metalness: 0.9, roughness: 0.42 }),
      amarillo: S({ color: 0xf2c200, roughness: 0.5 }), naranja: S({ color: 0xb8371c, roughness: 0.55 }), blanco: S({ color: 0xe9e9e4, roughness: 0.45 }),
    };
  }

  malla(g, m, p, padre, sombra = true) { const o = new THREE.Mesh(g, m); if (p) o.position.copy(p); o.castShadow = o.receiveShadow = sombra; (padre || this.s).add(o); return o; }
  caja(w, h, d, m, p, padre, r = 0.006) { return this.malla(uvCaja(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d)), m, p, padre); }
  cil(r, h, m, p, padre, seg = 16, r2 = r) { return this.malla(new THREE.CylinderGeometry(r2, r, h, seg), m, p, padre); }
  tubo(pts, r, m, padre, seg = 48) { return this.malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p)))), seg, r, 8), m, null, padre); }
  entre(a, b, r, m, padre) { const o = this.cil(r, a.distanceTo(b), m, a.clone().lerp(b, 0.5), padre, 10); o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return o; }
  // aislador con campanas a lo largo de +Y
  aislador(n, h, r, m, padre, r0 = r * 0.5) {
    const p = [new THREE.Vector2(0, 0), new THREE.Vector2(r0, 0)];
    for (let i = 0; i < n; i++) { const y = (i + 0.35) / n * h, q = i % 2 ? r * 0.82 : r, e = h / n; p.push(new THREE.Vector2(r0, y), new THREE.Vector2(q, y + e * 0.18), new THREE.Vector2(q, y + e * 0.28), new THREE.Vector2(r0, y + e * 0.55)); }
    p.push(new THREE.Vector2(r0, h), new THREE.Vector2(0, h));
    const g = new THREE.LatheGeometry(p, 22); g.computeVertexNormals(); return this.malla(g, m, null, padre);
  }

  // ----- poste de hormigón con caras rebajadas -----
  poste() {
    const H = 12, G = this.poste_ = new THREE.Group(); this.s.add(G);
    const bx = (y) => 0.40 - 0.175 * (y / H), bz = (y) => 0.30 - 0.11 * (y / H); this.bz = bz; this.bx = bx;
    const af = (g, fx) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) fx(p, i); return uvCaja(g, 0.8); };
    for (const s of [-1, 1]) {
      const g = af(new THREE.BoxGeometry(1, H, 1, 1, 24, 1), (p, i) => { const y = p.getY(i) + H / 2, a = p.getX(i) * s > 0, w = bx(y); p.setXYZ(i, s * (a ? w / 2 : w / 2 - 0.075), y, p.getZ(i) * bz(y)); });
      this.malla(g, this.M.hormigon, null, G);
    }
    const alma = af(new THREE.BoxGeometry(1, H, 1, 1, 24, 1), (p, i) => { const y = p.getY(i) + H / 2; p.setXYZ(i, p.getX(i) * (bx(y) - 0.1), y, p.getZ(i) * 0.09); });
    this.malla(alma, this.M.hormigon, null, G);
    for (let y = 0.02; y < 7.4; y += 1.22) { const g = af(new THREE.BoxGeometry(1, 0.10, 1), (p, i) => { const q = p.getY(i) + y + 0.05; p.setXYZ(i, p.getX(i) * (bx(q) - 0.1), q, p.getZ(i) * (bz(q) - 0.025)); }); this.malla(g, this.M.hormigon, null, G); }
    const top = af(new THREE.BoxGeometry(1, 4.5, 1, 1, 8, 1), (p, i) => { const y = p.getY(i) + 2.25 + 7.5; p.setXYZ(i, p.getX(i) * (bx(y) - 0.1), y, p.getZ(i) * (bz(y) - 0.006)); }); this.malla(top, this.M.hormigon, null, G);
    // agujeros pasantes de la parte alta
    const ag = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.005, 10).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1c1a17 }), 140), M = new THREE.Matrix4();
    for (let i = 0; i < 70; i++) for (const s of [0, 1]) { const y = 5.0 + i * 0.098; ag.setMatrixAt(i * 2 + s, M.makeTranslation((s ? 1 : -1) * (bx(y) / 2 + 0.0005), y, (i % 2 ? 0.03 : -0.03))); }
    ag.frustumCulled = false; G.add(ag);
    // banda amarilla con el número del ETC (caras laterales y rebaje)
    const cara = (w, h, txt) => lienzo(256, 1024, (g, W, H2) => {
      g.fillStyle = '#d9a514'; g.fillRect(0, 0, W, H2);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,70,30' : '240,200,90'},${Math.random() * 0.13})`; g.fillRect(Math.random() * W, Math.random() * H2, 1 + Math.random() * 7, 1 + Math.random() * 12); }
      g.fillStyle = '#1b1813'; g.font = '900 178px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (txt) [...NUMERO].forEach((c, i) => g.fillText(c, W / 2, 118 + i * 196));
    });
    const Y0 = 1.45, Y1 = 2.95;
    for (const [s, tx] of [[1, true], [-1, true]]) {
      const w = bz(2.2), g = new THREE.PlaneGeometry(w, Y1 - Y0); g.rotateY(s * Math.PI / 2);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + (Y0 + Y1) / 2; p.setXYZ(i, s * (bx(y) / 2 + 0.0025), y, Math.sign(p.getZ(i)) * bz(y) / 2); }
      g.computeVertexNormals(); this.malla(g, new THREE.MeshStandardMaterial({ map: cara(1, 1, tx), roughness: 0.9, normalMap: this.M.hormigon.normalMap }), null, G);
    }
    this.numPos = V(bx(2.2) / 2, 2.2, 0);
    const fr = new THREE.PlaneGeometry(0.075, 1.5); for (const s of [-1, 1]) this.malla(fr, new THREE.MeshStandardMaterial({ map: cara(1, 1, false), roughness: 0.9 }), V(s * (bx(2.2) / 2 - 0.038), 2.2, bz(2.2) / 2 + 0.003), G);
    const base = this.malla(new THREE.CylinderGeometry(0.5, 0.75, 0.10, 18), new THREE.MeshStandardMaterial({ color: 0xa08a70, roughness: 1, map: this.M.hormigon.map }), V(0, 0.0, 0), G);
    base.scale.set(1.1, 1, 0.9);
    const o = new THREE.Mesh(SOMBRA.g, SOMBRA.m()); o.scale.set(1.8, 1, 1.6); o.position.y = 0.06; G.add(o);
    // bajante de tierra
    this.tubo([[0.12, 7.3, 0.16], [0.13, 6, 0.16], [0.14, 4, 0.165], [0.15, 2, 0.168], [0.16, 0.05, 0.175]], 0.005, this.M.cobre, G);
  }

  // ----- crucetas, seccionadores, retenciones y línea -----
  cruceta() {
    const G = new THREE.Group(); this.s.add(G); const M = this.M, y = 10.35; this.fases = [-1.35, -0.62, 1.12];
    for (const z of [-0.19, 0.19]) { this.caja(3.1, 0.09, 0.075, M.galva, V(0, y, z), G); this.caja(3.1, 0.012, 0.11, M.galva, V(0, y + 0.045, z), G); }
    for (const x of [-0.6, 0.6]) this.entre(V(x, y, 0.19), V(0, y - 0.75, 0.13), 0.016, M.galva, G);
    for (const x of this.fases) {
      for (const s of [-1, 1]) {
        // retención de línea
        const a = V(x, y + 0.08, s * 0.24), r = new THREE.Group(); r.position.copy(a); r.rotation.x = s * Math.PI / 2 * 0.985; G.add(r);
        this.cil(0.012, 0.10, M.galva, V(0, 0.05, 0), r); const i = this.aislador(9, 0.46, 0.05, M.silicona, r, 0.016); i.position.y = 0.09; this.cil(0.022, 0.14, M.alu, V(0, 0.62, 0), r);
        // conductor hasta el próximo poste, con flecha
        const pts = []; for (let k = 0; k <= 16; k++) { const f = k / 16; pts.push(V(x * (1 + 0 * f), y + 0.08 - Math.sin(Math.PI * f) * 0.9, s * (0.95 + f * 49))); }
        this.tubo(pts, 0.0095, M.cable, G, 60).castShadow = false;
        // aislador soporte y cuchilla seccionadora
        const b = new THREE.Group(); b.position.set(x + 0.02, y - 0.05, s * 0.19); b.rotation.x = Math.PI; G.add(b); this.aislador(5, 0.20, 0.055, M.porcelana, b, 0.032);
        const d = this.aislador(6, 0.19, 0.052, M.descargador, G, 0.03); d.position.set(x + 0.18, y + 0.14, s * 0.22);
        this.cil(0.012, 0.14, M.galva, V(x + 0.18, y + 0.09, s * 0.22), G);
        this.tubo([V(x + 0.18, y + 0.34, s * 0.22), V(x + 0.17, y + 0.46, s * 0.38), V(x + 0.05, y + 0.25, s * 0.75), V(x, y + 0.08, s * 0.95)], 0.0045, M.cable, G, 24);
      }
      this.entre(V(x + 0.02, y - 0.27, -0.22), V(x + 0.02, y - 0.30, 0.20), 0.011, M.cobre, G); // cuchilla de bypass (abierta en servicio normal)
      G.children.at(-1).rotation.x += 0.75; G.children.at(-1).position.set(x + 0.02, y - 0.43, 0.04);
    }
    // postes vecinos, simples
    for (const z of [-50, 50, -100, 100]) {
      this.caja(0.27, 11.6, 0.22, M.hormigon, V(0, 5.8, z), G, 0); this.caja(3.1, 0.09, 0.1, M.galva, V(0, y, z), G, 0);
      for (const x of this.fases) { const i = this.aislador(5, 0.2, 0.06, M.porcelana, G); i.position.set(x, y + 0.04, z); }
    }
    for (const x of this.fases) for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 10; k++) { const f = k / 10; pts.push(V(x, y + 0.2 - Math.sin(Math.PI * f) * 0.9, s * (50 + f * 50))); } this.tubo(pts, 0.0095, M.cable, G, 30).castShadow = false; }
  }

  reconectador() {
    const G = this.osm = new THREE.Group(); G.position.set(0, TANQUE.y, TANQUE.z); this.s.add(G); const M = this.M;
    const W = 0.76, D = 0.66, H = 0.36;
    // tanque de aluminio con la parte superior inclinada
    const sh = new THREE.Shape(); sh.moveTo(-D / 2, 0); sh.lineTo(D / 2, 0); sh.lineTo(D / 2, H * 0.72); sh.lineTo(D * 0.30, H); sh.lineTo(-D * 0.30, H); sh.lineTo(-D / 2, H * 0.72); sh.closePath();
    const tg = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }); tg.translate(0, 0, -W / 2); tg.rotateY(Math.PI / 2);
    this.malla(uvCaja(tg), M.tanque, null, G);
    // bornes
    this.bornes = [];
    for (const s of [-1, 1]) for (const [i, x] of [-0.25, 0, 0.25].entries()) {
      const b = new THREE.Group(); b.position.set(x, H * 0.86, s * D * 0.37); b.rotation.set(s * 0.34, 0, -x * 1.1); G.add(b);
      this.cil(0.062, 0.03, M.galva, V(0, 0.01, 0), b); this.aislador(10, 0.40, 0.066, M.silicona, b, 0.036); this.cil(0.014, 0.10, M.alu, V(0, 0.44, 0), b); this.caja(0.05, 0.05, 0.03, M.alu, V(0, 0.48, 0), b);
      b.updateMatrixWorld(true); this.bornes.push({ s, i, p: b.localToWorld(V(0, 0.48, 0)) });
      const d = this.aislador(6, 0.19, 0.05, M.descargador, G, 0.03); d.position.set(x, H * 0.55, s * (D / 2 + 0.17)); this.caja(0.04, 0.02, 0.22, M.galva, V(x, H * 0.52, s * (D / 2 + 0.09)), G, 0.003);
      this.tubo([V(x, H * 0.55 + 0.19, s * (D / 2 + 0.17)), V(x, H + 0.22, s * (D / 2 + 0.24)), G.worldToLocal(this.bornes.at(-1).p.clone())], 0.004, M.cable, G, 18);
    }
    // herrajes
    for (const x of [-0.31, 0.31]) { this.caja(0.055, 0.16, 0.95, M.galva, V(x, -0.03, 0.12), G); this.caja(0.10, 0.10, 0.045, M.galva, V(x, -0.09, -0.30), G); this.caja(0.10, 0.10, 0.045, M.galva, V(x, -0.09, 0.30), G); }
    // barra con X3 X2 X1 calados
    const rot = lienzo(1024, 128, (g, w, h) => { g.fillStyle = '#a4a9ab'; g.fillRect(0, 0, w, h); g.fillStyle = '#dbe6ee'; g.font = '700 104px "Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('X3', 170, 68); g.fillText('X2', 512, 68); g.fillText('X1', 860, 68); });
    const barra = this.caja(0.74, 0.012, 0.10, M.galva, V(0, -0.145, 0.42), G, 0.002); barra.rotation.x = 0.0;
    const et = this.malla(new THREE.PlaneGeometry(0.7, 0.088).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: rot, roughness: 0.5, metalness: 0.4 }), V(0, -0.153, 0.42), G, false); et.rotation.y = Math.PI;
    for (const x of [-0.14, 0.14]) { this.caja(0.06, 0.10, 0.62, M.galva, V(x, -0.03, 0.62), G); }
    this.caja(0.62, 0.10, 0.06, M.galva, V(0, -0.03, 0.72), G); this.caja(0.5, 0.36, 0.05, M.galva, V(0, 0.02, 0.80), G);
    this.caja(0.60, 0.07, 0.05, M.galva, V(0, 0.1, 1.14), G); this.caja(0.60, 0.07, 0.05, M.galva, V(0, -0.12, 1.14), G);
    for (const x of [-0.24, 0.24]) for (const y of [0.1, -0.12]) this.entre(V(x, y, 0.80), V(x, y, 1.19), 0.009, M.galva, G);
    // fondo: placa del conector, cable de control, indicador y gancho
    this.caja(0.24, 0.012, 0.22, M.tanque, V(-0.17, -0.006, 0.13), G, 0.004); for (const x of [-0.08, 0.08]) for (const z of [-0.08, 0.08]) this.cil(0.008, 0.014, M.galva, V(-0.17 + x, -0.013, 0.13 + z), G, 8);
    this.caja(0.10, 0.085, 0.085, M.negro, V(-0.17, -0.052, 0.13), G, 0.01); this.caja(0.055, 0.06, 0.06, M.negro, V(-0.25, -0.052, 0.13), G, 0.01);
    const cuad = (cerr) => lienzo(256, 160, (g, w, h) => {
      g.fillStyle = cerr ? '#d8141a' : '#0c9a2c'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#fff';
      if (cerr) g.fillRect(34, 66, 188, 28); else { g.lineWidth = 20; g.beginPath(); g.ellipse(128, 80, 84, 44, 0, 0, 7); g.stroke(); }
    });
    this.texInd = [cuad(false), cuad(true)];
    this.caja(0.15, 0.012, 0.10, M.negro, V(0.13, -0.008, 0.10), G, 0.003);
    const mi = new THREE.MeshStandardMaterial({ map: this.texInd[1], roughness: 0.35, emissive: 0xffffff, emissiveMap: this.texInd[1], emissiveIntensity: 0.55 });
    this.ind = this.malla(new THREE.PlaneGeometry(0.125, 0.078).rotateX(Math.PI / 2), mi, V(0.13, -0.0155, 0.10), G, false);
    this.indPos = G.localToWorld(V(0.13, -0.02, 0.10));
    const gn = this.gan = new THREE.Group(); gn.position.set(0.0, 0, 0.20); G.add(gn);
    this.caja(0.05, 0.02, 0.05, M.galva, V(0, -0.008, 0), gn, 0.004); const va = new THREE.Group(); gn.add(va); this.ganMovil = va;
    this.cil(0.008, 0.16, M.acero, V(0, -0.0, 0), va, 10);
    const an = this.malla(new THREE.TorusGeometry(0.036, 0.0085, 10, 26), M.amarillo, V(0, -0.12, 0), va); this.cil(0.012, 0.03, M.amarillo, V(0, -0.075, 0), va, 10); an.rotation.y = 0.3;
    const ag = new THREE.Mesh(new THREE.SphereGeometry(0.11), new THREE.MeshBasicMaterial({ visible: false })); ag.position.y = -0.1; va.add(ag); ag.userData.accion = 'gancho'; this.tocables.push(ag);
    this.ganPos = G.localToWorld(V(0, -0.155, 0.20));
  }

  trafo() { // transformador auxiliar, arriba del gabinete
    const G = new THREE.Group(); G.position.set(0, 7.55, 0.5); this.s.add(G); const M = this.M;
    this.caja(0.52, 0.012, 0.50, M.galva, V(0, 0, 0.02), G, 0.003); for (const x of [-0.24, 0.24]) this.caja(0.05, 0.06, 0.62, M.galva, V(x, -0.035, -0.06), G, 0.004);
    const b = this.malla(new THREE.CylinderGeometry(0.13, 0.19, 0.27, 28), M.epoxi, V(0, 0.145, 0.03), G); b.scale.z = 0.85; this.malla(new THREE.SphereGeometry(0.13, 24, 12, 0, 6.3, 0, 1.57), M.epoxi, V(0, 0.28, 0.03), G).scale.set(1, 0.6, 0.85);
    this.trafoB = [];
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.07, 0.32, 0.03); g.rotation.z = -s * 0.55; G.add(g); this.aislador(7, 0.27, 0.062, M.descargador, g, 0.036); this.cil(0.008, 0.05, M.alu, V(0, 0.29, 0), g); g.updateMatrixWorld(true); this.trafoB.push(g.localToWorld(V(0, 0.31, 0))); }
    this.caja(0.09, 0.012, 0.14, M.alu, V(0, 0.16, 0.2), G, 0.002);
  }

  cables() {
    const M = this.M, y = 10.35, G = new THREE.Group(); this.s.add(G);
    for (const b of this.bornes) {
      const x = this.fases[b.i], z = b.s * 0.95, A = V(x, y + 0.06, z), B = V(x + 0.02, y - 0.28, b.s * 0.2), P = b.p;
      this.tubo([A, V(x + 0.02, y - 0.28, z * 0.9), V(x + 0.03, y - 0.42, b.s * 0.5), B], 0.012, M.cable, G, 28);
      const l = (b.i - 1) * 0.35, af = b.s < 0 ? -0.65 : 0.0;
      const C1 = b.s < 0
        ? [B, V(x * 0.95, y - 0.55, -0.5), V(x * 0.7 + l, 9.4, -1.5), V(P.x + l * 1.1, 8.85, -1.85), V(P.x + l * 0.5, 8.45, P.z - 0.28), P]
        : [B, V(x, y - 0.6, 0.25), V(x * 0.85 + l * 0.6, 9.5, -0.15), V(P.x + l * 1.2 + (b.i === 1 ? 0.33 : 0), 8.9, -0.38), V(P.x + l * 0.4, 8.45, P.z + 0.06), P];
      this.tubo(C1, 0.014, M.cable, G, 64); void af;
    }
    this.tubo([this.trafoB[0], V(-0.4, 8.35, 0.62), V(-0.75, 9.3, 0.62), V(-0.6, 10.05, 0.22)], 0.006, M.cable, G); this.tubo([this.trafoB[1], V(0.45, 8.3, 0.62), V(1.0, 9.3, 0.62), V(1.13, 10.05, 0.22)], 0.006, M.cable, G);
    // cable de control: del tanque al gabinete
    const q = this.osm.localToWorld(V(-0.29, -0.052, 0.13));
    this.tubo([q, V(-0.42, 7.38, -0.75), V(-0.34, 7.1, -0.4), V(-0.225, 6.6, -0.1), V(-0.21, 5.6, 0.0), V(-0.21, 4.7, 0.02), V(-0.2, 4.22, 0.1), V(-0.14, 4.17, 0.3), V(-0.13, 4.36, 0.38)], 0.013, M.cable, G, 90);
    this.tubo([V(0.05, 7.6, 0.6), V(0.21, 7.3, 0.35), V(0.2, 6.5, 0.17), V(0.2, 5, 0.17), V(0.18, 4.25, 0.2), V(0.12, 4.2, 0.34), V(0.12, 4.36, 0.38)], 0.007, M.cable, G, 70);
    const z = (yy) => this.bz(yy) / 2 + 0.004; // zunchos
    for (const yy of [3.4, 5.9, 6.8]) this.caja(this.bx(yy) + 0.012, 0.018, z(yy) * 2 + 0.004, M.acero, V(0, yy, 0), G, 0);
  }

  // ----- gabinete RC5_4 -----
  gabinete() {
    const { w, h, d, y, z } = GAB, G = this.gab = new THREE.Group(); G.position.set(0, y, z); this.s.add(G); const M = this.M, e = 0.012;
    this.caja(w, h, e, M.gab, V(0, h / 2, e / 2), G); this.caja(e, h, d, M.gab, V(-w / 2 + e / 2, h / 2, d / 2), G); this.caja(e, h, d, M.gab, V(w / 2 - e / 2, h / 2, d / 2), G);
    this.caja(w, e, d, M.gab, V(0, e / 2, d / 2), G); this.caja(w + 0.02, e, d + 0.03, M.gab, V(0, h - e / 2, d / 2 + 0.01), G);
    for (const x of [-0.17, 0.17]) { this.caja(0.05, 0.05, 0.16, M.galva, V(x, h + 0.02, -0.04), G); this.caja(0.05, 0.05, 0.16, M.galva, V(x, -0.03, -0.04), G); const a = this.malla(new THREE.TorusGeometry(0.02, 0.005, 8, 18), M.galva, V(x * 1.2, h + 0.02, d / 2), G); a.rotation.y = 1.57; }
    for (const x of [-0.13, 0.12]) this.cil(0.02, 0.05, M.negro, V(x, -0.02, 0.14), G);
    // burlete
    const b = (ww, hh, p) => this.caja(ww, hh, 0.012, M.goma, p, G, 0.004);
    b(w - 0.012, 0.014, V(0, h - 0.018, d)); b(w - 0.012, 0.014, V(0, 0.012, d)); b(0.014, h - 0.02, V(-w / 2 + 0.012, h / 2, d)); b(0.014, h - 0.02, V(w / 2 - 0.012, h / 2, d));
    // puerta interna
    const pi = this.pi = new THREE.Group(); pi.position.set(0, 0, FRENTE - z); G.add(pi);
    this.caja(w - 0.04, h - 0.05, 0.008, M.gab, V(0, h / 2 - 0.002, -0.004), pi, 0.002);
    for (const yy of [0.12, h - 0.14]) this.caja(0.02, 0.06, 0.02, M.negro, V(-w / 2 + 0.032, yy, 0.012), pi, 0.004);
    const luz = this.malla(new THREE.BoxGeometry(w * 0.7, 0.008, 0.012), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf4ff, emissiveIntensity: 2.2 }), V(0, h - 0.022, d - 0.03), G, false); this.tiraLed = luz;
    this.luzGab = new THREE.PointLight(0xf0f6ff, 0, 1.2, 2); this.luzGab.position.set(0, h - 0.05, d + 0.02); G.add(this.luzGab);
    this.etiquetas(pi); this.panel(pi); this.llaves(pi); this.usb(pi);

    // puerta externa: abre hacia la izquierda, como en la foto
    const p = this.puerta = new THREE.Group(); p.position.set(-w / 2, 0, d + 0.008); G.add(p);
    this.caja(w, h, 0.016, M.gab, V(w / 2, h / 2, 0.012), p, 0.005);
    for (const [ww, hh, x, yy] of [[w, 0.02, w / 2, 0.01], [w, 0.02, w / 2, h - 0.01], [0.02, h, 0.01, h / 2], [0.02, h, w - 0.01, h / 2]]) this.caja(ww, hh, 0.02, M.gab, V(x, yy, 0.0), p, 0.004);
    const doc = lienzo(400, 300, (g) => { g.fillStyle = '#f4f3ee'; g.fillRect(0, 0, 400, 300); g.fillStyle = '#20376f'; g.fillRect(20, 18, 360, 34); g.fillStyle = '#fff'; g.font = '700 22px Arial'; g.fillText('ANDE  ·  ETC ' + NUMERO, 32, 43); g.fillStyle = '#666'; for (let i = 0; i < 11; i++) g.fillRect(24, 74 + i * 19, 200 + ((i * 97) % 150), 5); });
    const ho = this.malla(new THREE.PlaneGeometry(0.2, 0.15), new THREE.MeshStandardMaterial({ map: doc, roughness: 0.8 }), V(w * 0.5, h * 0.66, -0.0), p, false); ho.rotation.y = Math.PI; ho.position.z = 0.002;
    this.caja(0.24, 0.17, 0.016, M.blanco, V(w * 0.5, h * 0.36, -0.004), p, 0.004);
    this.manija = this.caja(0.026, 0.13, 0.022, M.negro, V(w - 0.045, h * 0.5, 0.032), p, 0.006);
    this.candado = new THREE.Group(); this.candado.position.set(w - 0.045, h * 0.5 - 0.10, 0.034); p.add(this.candado);
    this.caja(0.036, 0.034, 0.018, new THREE.MeshStandardMaterial({ color: 0xb98a35, metalness: 0.9, roughness: 0.35 }), V(0, 0, 0), this.candado, 0.004); this.malla(new THREE.TorusGeometry(0.013, 0.0032, 8, 16, Math.PI), M.acero, V(0, 0.017, 0), this.candado);
    const zp = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), new THREE.MeshBasicMaterial({ visible: false })); zp.position.set(w / 2, h / 2, 0.01); p.add(zp); zp.userData.accion = 'puerta'; this.tocables.push(zp);
  }

  etiquetas(p) {
    const plano = (ww, hh, W, H, x, y, f, mt = {}) => { const t = lienzo(W, H, f), o = this.malla(new THREE.PlaneGeometry(ww, hh), new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, ...mt }), V(x, y, 0.0012), p, false); o.receiveShadow = true; return o; };
    const tel = (g, x, y, s, c) => { g.save(); g.strokeStyle = g.fillStyle = c; g.lineWidth = s * 0.09; g.beginPath(); g.ellipse(x, y, s * 0.72, s * 0.46, -0.2, 0, 7); g.stroke(); g.font = `italic 900 ${s * 0.52}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TEL', x, y + 1); g.restore(); };
    this.tel = tel;
    plano(0.135, 0.052, 1000, 385, -0.158, 0.352, (g, w, h) => {
      g.fillStyle = '#f1f0ec'; g.fillRect(0, 0, w, h); tel(g, 200, 90, 90, '#222'); g.fillStyle = '#222'; g.font = '700 78px Arial'; g.fillText('TAVRIDA ELECTRIC', 290, 116, 650);
      for (let i = 0; i < 46; i++) if ((i * 7919) % 5 > 1) g.fillRect(70 + i * 5.4, 180, 3.6, 90); g.font = '30px Arial'; g.fillText('SN: 82100100', 70, 325); g.textAlign = 'center'; g.font = '34px Arial'; g.fillText('RECLOSER CONTROL CUBICLE', 670, 200); g.fillText('RC5_4', 670, 255); g.fillText('24.11.2020', 670, 325);
    });
    plano(0.112, 0.094, 840, 705, 0.048, 0.378, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#c6c8c9'); gr.addColorStop(0.5, '#dcdddd'); gr.addColorStop(1, '#b4b7b9'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (const [x, y] of [[50, 50], [790, 50], [50, 655], [790, 655]]) { g.fillStyle = '#777'; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); }
      tel(g, 175, 62, 80, '#222'); g.fillStyle = '#1d1d1d'; g.font = '700 56px Arial'; g.fillText('TAVRIDA ELECTRIC', 245, 82, 480); g.font = '700 33px Arial'; g.fillText('Gabinete de Control de Reconectador RC5_4', 60, 142, 720);
      const f = [['Tensión nominal de alimentación, Ua (V)', '85-265 CA / 110-220 CC'], ['Frecuencia nominal, Fa (Hz)', '50/60'], ['Consumo, (VA)', 'máx 75'], ['Peso, (kg)', '44'], ['Grado de Protección', 'IP 65'], ['Año de fabricación', '2020']];
      f.forEach(([a, b], i) => { const yy = 166 + i * 68; g.fillRect(40, yy, 760, 5); g.font = '700 28px Arial'; g.textAlign = 'left'; g.fillText(a, 50, yy + 44, 440); g.textAlign = 'center'; g.fillText(b, 655, yy + 44, 280); }); g.fillRect(40, 574, 760, 5); g.fillRect(510, 166, 6, 410); g.font = '700 32px Arial'; g.fillText('IEEE C37.60/IEC 62271-111', 420, 630);
    }, { metalness: 0.15, roughness: 0.42 });
    const cinta = (txt, ww, x, y) => plano(ww, 0.021, Math.round(ww * 7000), 147, x, y, (g, w, h) => { g.fillStyle = '#f0efeb'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1c1c'; g.font = '64px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2, w - 30); });
    cinta('ENTRADA CA1  ENTRADA CA2  BATERÍA', 0.132, -0.158, 0.262); cinta('TOMACORRIENTE', 0.062, 0.018, 0.262); cinta('DPS', 0.05, 0.128, 0.262); cinta('FUSIBLES', 0.052, 0.182, 0.262);
    plano(0.075, 0.05, 480, 320, 0.17, 0.075, (g) => { g.fillStyle = '#f2b90d'; g.fillRect(0, 0, 480, 320); g.fillStyle = '#111'; g.beginPath(); g.moveTo(110, 40); g.lineTo(200, 200); g.lineTo(20, 200); g.fill(); g.fillStyle = '#f2b90d'; g.beginPath(); g.moveTo(118, 82); g.lineTo(90, 135); g.lineTo(112, 135); g.lineTo(98, 184); g.lineTo(136, 118); g.lineTo(112, 118); g.fill(); g.fillStyle = '#111'; g.font = '900 52px Arial'; g.fillText('RIESGO', 218, 110); g.fillText('ELÉCTRICO', 218, 170, 245); g.font = '34px Arial'; g.fillText('Solo personal autorizado', 24, 270); });
    // tomacorriente, DPS y fusibles
    const M = this.M; this.caja(0.115, 0.062, 0.003, M.gab, V(0.03, 0.198, 0.001), p, 0.001); this.caja(0.036, 0.034, 0.012, M.negro, V(0.018, 0.2, 0.004), p, 0.003);
    const hueco = new THREE.MeshBasicMaterial({ color: 0 }); for (const x of [-0.007, 0.007]) this.caja(0.0032, 0.0095, 0.002, hueco, V(0.018 + x, 0.195, 0.0101), p, 0); this.cil(0.003, 0.002, hueco, V(0.018, 0.208, 0.0101), p, 14).rotation.x = 1.57;
    this.caja(0.026, 0.004, 0.012, M.blanco, V(-0.165, 0.735, 0.006), p, 0.001); this.caja(0.004, 0.02, 0.004, M.blanco, V(-0.176, 0.744, 0.004), p, 0.001); // gancho de la puerta
    this.caja(0.036, 0.05, 0.03, M.blanco, V(0.196, 0.2, 0.012), p, 0.002); // tapa de reserva
    const dps = lienzo(140, 300, (g) => { g.fillStyle = '#e9e8e3'; g.fillRect(0, 0, 140, 300); g.fillStyle = '#26282b'; g.font = '900 25px Arial'; g.fillText('GENERICA', 5, 34, 130); g.fillRect(5, 44, 130, 18); g.font = '17px Arial'; ['Uc 230 V~  50 Hz', 'In 10 kA (8/20)', 'Imax 40 kA (8/20)', 'Up 1.8 kV'].forEach((q, i) => g.fillText(q, 5, 88 + i * 24, 130)); }); 
    for (const i of [0, 1]) { this.caja(0.0175, 0.075, 0.03, M.blanco, V(0.108 + i * 0.018, 0.2, 0.012), p, 0.002); this.malla(new THREE.PlaneGeometry(0.0163, 0.035), new THREE.MeshStandardMaterial({ map: dps, roughness: 0.5 }), V(0.108 + i * 0.018, 0.2185, 0.0273), p, false); this.caja(0.010, 0.016, 0.002, new THREE.MeshStandardMaterial({ color: 0x40598f, roughness: 0.3 }), V(0.108 + i * 0.018, 0.198, 0.0275), p, 0.0005); }
    for (const i of [0, 1]) { this.caja(0.0175, 0.075, 0.034, M.negro, V(0.150 + i * 0.018, 0.2, 0.014), p, 0.002); this.caja(0.008, 0.005, 0.002, new THREE.MeshStandardMaterial({ color: 0xff3010, emissive: 0xff2a08, emissiveIntensity: 1.2 }), V(0.150 + i * 0.018, 0.185, 0.0315), p, 0); }
  }

  panel(p) {
    const cx = CPM.x, cy = CPM.y - GAB.y, G = this.cpm = new THREE.Group(); G.position.set(cx, cy, 0.001); p.add(G);
    const k = 2.4, W = Math.round(FX * k), H = Math.round(FY * k);
    const t = lienzo(W, H, (g) => {
      g.scale(k, k);
      let gr = g.createLinearGradient(0, 0, 0, FY); gr.addColorStop(0, '#056b4c'); gr.addColorStop(1, '#045a40'); g.fillStyle = gr; g.fillRect(0, 0, FX, FY);
      gr = g.createLinearGradient(0, 0, 0, 175); gr.addColorStop(0, '#a6adc4'); gr.addColorStop(1, '#9aa1b8'); g.fillStyle = gr; g.fillRect(0, 0, FX, 172);
      g.fillStyle = '#d5dad9'; for (let i = 0; i < 11; i++) { const a = 1.4 + i * 0.55; g.fillRect(0, 178 + i * 13.6, FX, Math.max(0.8, 6.5 - a)); }
      g.fillStyle = '#056649'; g.fillRect(108, 178, 480, 152); g.fillStyle = '#d5dad9'; g.fillRect(0, 336, FX, 1);
      const T = (s, x, y, z = 13.5, al = 'center', c = '#fff', w = 700) => { g.fillStyle = c; g.font = `${w} ${z}px Arial, Helvetica, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
      const o = '#14171c'; T('Malf.', 31, 54, 14, 'center', o); T('Alarma', 88, 54, 14, 'center', o); T('Bloqueo', 165, 55, 14, 'center', o); T('Prot. Activa', 245, 55, 14, 'center', o); T('Local', 321, 56, 14, 'center', o); T('Remoto', 382, 56, 14, 'center', o); T('Cerrado', 494, 56, 14, 'center', o); T('Abierto', 641, 56, 14, 'center', o);
      T('Presionar para Probar', 177, 363); T('Presionar para Ajustar', 181, 446);
      for (const [x, y] of [[159, 520], [161, 597], [162, 673], [483, 522], [483, 600], [481, 676]]) { T('On', x, y, 11.5); T('Off', x + 48, y, 11.5); }
      T('Protección', 217, 565, 14, 'left'); T('Falla a tierra', 217, 641, 14, 'left'); T('Falla Sensitiva', 217, 707, 14, 'left'); T('a Tierra', 217, 725, 14, 'left');
      T('Religamento', 474, 565, 14, 'right'); T('Linea Viva', 474, 641, 14, 'right'); T('Grupo Activo', 474, 789, 14, 'right');
      g.fillStyle = 'rgba(190,225,205,.16)'; g.fillRect(368, 700, 110, 34); g.strokeStyle = 'rgba(230,255,240,.25)'; g.strokeRect(368, 700, 110, 34); T('Restauración Aut.', 473, 710, 11, 'right'); T('de Alimentación', 473, 724, 11, 'right');
      for (let i = 1; i <= 4; i++) T(String(i), 470 + (i - 1) * 22, 741, 11.5); T('USB', 190, 748, 13);
      this.tel(g, 273, 829, 22, '#fff'); T('TAVRIDA ELECTRIC', 294, 830, 16, 'left', '#fff', 600);
      for (const l in LUCES) { const [x, y] = LUCES[l]; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 6.6, 0, 7); g.fill(); }
    });
    const base = this.malla(new THREE.PlaneGeometry(CPM.w, CPM.h), new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 }), V(0, 0, 0.0015), G, false); base.receiveShadow = true;
    this.caja(CPM.w + 0.004, CPM.h + 0.004, 0.003, this.M.negro, V(0, 0, -0.0008), G, 0.0008);
    // botones
    this.bot = {};
    const cap = (txt, cl) => lienzo(256, 256, (g) => {
      const c = { v: ['#1d8a5d', '#0f6e47', '#fff'], r: ['#e23a36', '#c21f22', '#fff'], g: ['#cfcedb', '#bdbccb', '#101218'] }[cl];
      const q = g.createRadialGradient(110, 90, 10, 128, 128, 140); q.addColorStop(0, c[0]); q.addColorStop(1, c[1]); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.fillStyle = g.strokeStyle = c[2]; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (txt === 'I') g.fillRect(114, 72, 28, 112);
      else if (txt === 'O') { g.lineWidth = 28; g.beginPath(); g.ellipse(128, 128, 50, 54, 0, 0, 7); g.stroke(); }
      else if (txt === '◐') { g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 44, 0, 7); g.stroke(); g.beginPath(); g.arc(128, 128, 44, -Math.PI / 2, Math.PI / 2); g.fill(); }
      else if (txt === 'ON|OFF') { g.font = '700 86px Arial'; g.fillText('ON', 128, 82); g.fillText('OFF', 128, 180, 180); g.fillRect(28, 124, 200, 9); }
      else { g.font = `700 ${txt.length > 4 ? 76 : txt.length > 3 ? 86 : 100}px Arial`; g.fillText(txt, 128, 132, 234); }
    });
    const esc = CPM.w / FX;
    for (const id in BOTONES) {
      const [px, py, r, txt, cl] = BOTONES[id], R = r * esc, [x, y] = aPanel(px, py), b = new THREE.Group(); b.position.set(x, y, 0.0015); G.add(b);
      const aro = this.malla(new THREE.RingGeometry(R * 0.98, R * 1.08, 40), new THREE.MeshStandardMaterial({ color: 0x0b1013, roughness: 0.6 }), V(0, 0, 0.0003), b, false); aro.receiveShadow = true;
      const mv = new THREE.Group(); b.add(mv);
      const pr = [[R, 0], [R, 0.0012], [R * 0.985, 0.0018], [R * 0.95, 0.0021]].map(([a, c]) => new THREE.Vector2(a, c));
      const lat = this.malla(new THREE.LatheGeometry(pr, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: { v: 0x0d6040, r: 0xb01c20, g: 0xb4b3c2 }[cl], roughness: 0.5, side: THREE.DoubleSide }), null, mv);
      const tapa = this.malla(new THREE.CircleGeometry(R * 0.955, 40), new THREE.MeshStandardMaterial({ map: cap(txt, cl), roughness: 0.5 }), V(0, 0, 0.0021), mv, false); tapa.receiveShadow = true; void lat;
      this.regBoton(id, mv, x, y, new THREE.CircleGeometry(R * 1.15, 16), b);
    }
    // cruz de navegación: cuatro sectores
    const R0 = 34 * esc, R1 = 58 * esc, [nx, ny] = aPanel(...NAV);
    for (const [id, a] of [['arriba', Math.PI / 2], ['izq', Math.PI], ['abajo', -Math.PI / 2], ['der', 0]]) {
      const da = 0.68, s = new THREE.Shape(); s.absarc(0, 0, R1, a - da, a + da, false); s.absarc(0, 0, R0, a + da * 0.88, a - da * 0.88, true); s.closePath();
      const b = new THREE.Group(); b.position.set(nx, ny, 0.0015); G.add(b); const mv = new THREE.Group(); b.add(mv);
      this.malla(new THREE.ExtrudeGeometry(s, { depth: 0.0011, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0005, bevelSegments: 2, curveSegments: 20 }), new THREE.MeshStandardMaterial({ color: 0xc6c5d3, roughness: 0.5 }), null, mv, false);
      const f = new THREE.Shape(); f.moveTo(0.0022, 0); f.lineTo(-0.0013, 0.0021); f.lineTo(-0.0013, -0.0021); const rm = (R0 + R1) / 2, fl = this.malla(new THREE.ShapeGeometry(f), new THREE.MeshStandardMaterial({ color: 0x22252a }), V(Math.cos(a) * rm, Math.sin(a) * rm, 0.0019), mv, false); fl.rotation.z = a;
      this.regBoton(id, mv, nx + Math.cos(a) * rm, ny + Math.sin(a) * rm, new THREE.CircleGeometry(R1 * 0.36, 12), G, true);
    }
    // luces
    this.led = {}; const lg = new THREE.SphereGeometry(5.0 * esc, 14, 8);
    for (const l in LUCES) {
      const [px, py, c] = LUCES[l], [x, y] = aPanel(px, py), m = new THREE.MeshStandardMaterial({ color: 0x3a3534, roughness: 0.25, emissive: TINTA[c], emissiveIntensity: 0 }), o = this.malla(lg, m, V(x, y, 0.0016), G, false); o.scale.z = 0.6;
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.m.halo ?? null, color: TINTA[c], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.42 })); h.scale.setScalar(0.012); h.position.set(x, y, 0.0045); h.visible = false; G.add(h);
      this.led[l] = { m, h, c };
    }
    // pantalla
    const cl = this.lcdC = document.createElement('canvas'); cl.width = 760; cl.height = 228; const tx = this.lcdT = new THREE.CanvasTexture(cl); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const [ax, ay] = aPanel(118, 191), [bx, by] = aPanel(578, 329), lw = bx - ax, lh = ay - by;
    this.caja(lw + 0.0016, lh + 0.0016, 0.003, new THREE.MeshStandardMaterial({ color: 0x1c4a16, roughness: 0.5 }), V((ax + bx) / 2, (ay + by) / 2, 0.0012), G, 0.001);
    this.lcdM = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.25, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0 });
    this.malla(new THREE.PlaneGeometry(lw, lh), this.lcdM, V((ax + bx) / 2, (ay + by) / 2, 0.0031), G, false).receiveShadow = true;
    const [ux, uy] = aPanel(189, 806); this.usbPos = [ux, uy];
  }
  regBoton(id, mv, x, y, geo, padre, abs) {
    const z = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false })); z.position.set(abs ? x : 0, abs ? y : 0, 0.004); padre.add(z); z.userData.accion = 'boton:' + id; this.tocables.push(z);
    this.bot[id] = { mv, x, y, t: 0 };
  }

  llaves(p) { // térmicas: Entrada CA1, Entrada CA2 y Batería
    const M = this.M, x0 = -0.215, y = 0.2; this.tmP = {};
    const cara = (lbl) => lienzo(140, 300, (g) => { g.fillStyle = '#e9e8e3'; g.fillRect(0, 0, 140, 300); g.fillStyle = '#1f57a8'; g.fillStyle = '#0f6fc0'; g.font = '900 34px Arial'; g.fillText('HYUNDAI', 4, 44, 132); g.fillStyle = '#333'; g.font = '700 22px Arial'; g.fillText(lbl, 6, 74, 128); g.fillStyle = '#777'; g.fillRect(10, 270, 120, 3); });
    let i = 0;
    for (const [k, polos] of [['ca1', 2], ['ca2', 2], ['bat', 1]]) {
      const G = new THREE.Group(); G.position.set(x0 + (i + polos / 2) * 0.0178, y, 0); p.add(G); i += polos;
      this.caja(0.0178 * polos - 0.0006, 0.082, 0.026, M.blanco, V(0, 0, 0.012), G, 0.002); this.caja(0.0178 * polos - 0.0006, 0.044, 0.014, M.blanco, V(0, 0, 0.029), G, 0.002);
      for (let q = 0; q < polos; q++) { const xx = (q - (polos - 1) / 2) * 0.0178; this.malla(new THREE.PlaneGeometry(0.0165, 0.0175), new THREE.MeshStandardMaterial({ map: cara(k === 'bat' ? 'HGD 63N C16' : 'HGD 63M'), roughness: 0.5 }), V(xx, 0.031, 0.0253), G, false); this.caja(0.012, 0.024, 0.002, M.negro, V(xx, 0.0, 0.0355), G, 0.0008); this.malla(new THREE.PlaneGeometry(0.011, 0.006), new THREE.MeshStandardMaterial({ map: this.ion ??= lienzo(110, 60, (g) => { g.fillStyle = '#17181a'; g.fillRect(0, 0, 110, 60); g.fillStyle = '#e8e8e8'; g.font = '700 34px Arial'; g.fillText('I-ON', 18, 42, 76); }), roughness: 0.5 }), V(xx, -0.008, 0.0367), G, false); }
      const pal = new THREE.Group(); pal.position.set(0, 0, 0.033); G.add(pal);
      for (let q = 0; q < polos; q++) this.caja(0.0095, 0.010, 0.020, M.negro, V((q - (polos - 1) / 2) * 0.0178, 0, 0.010), pal, 0.002);
      if (polos > 1) this.caja(0.0178 * polos - 0.001, 0.007, 0.008, M.negro, V(0, 0.001, 0.0185), pal, 0.002);
      const z = new THREE.Mesh(new THREE.BoxGeometry(0.0178 * polos, 0.09, 0.05), new THREE.MeshBasicMaterial({ visible: false })); z.position.z = 0.025; G.add(z); z.userData.accion = 'tm:' + k; this.tocables.push(z);
      this.tmP[k] = { pal, pos: V(G.position.x, y, 0.05) };
    }
  }

  usb(p) {
    const M = this.M, G = new THREE.Group(); G.position.set(CPM.x + this.usbPos[0], CPM.y - GAB.y + this.usbPos[1], 0.0025); p.add(G); this.usbG = G;
    this.caja(0.0245, 0.0275, 0.002, M.acero, V(0, 0, 0.0005), G, 0.0006); for (const s of [-1, 1]) this.cil(0.0021, 0.0014, M.galva, V(s * 0.0097, 0.004, 0.0022), G, 10).rotation.x = 1.57;
    this.caja(0.0118, 0.0108, 0.0016, M.negro, V(0, 0.004, 0.0013), G, 0.0006); this.caja(0.0055, 0.003, 0.002, M.blanco, V(0, 0.0045, 0.0014), G, 0.0003);
    const t = this.usbTapa = new THREE.Group(); t.position.set(0, 0.0125, 0.0022); G.add(t); this.caja(0.0125, 0.0155, 0.0018, M.blanco, V(0, -0.0105, 0.0008), t, 0.0008); this.caja(0.0108, 0.0050, 0.0026, M.goma, V(0, -0.0012, 0.001), t, 0.0008); this.caja(0.005, 0.0018, 0.0026, M.blanco, V(0, -0.0176, 0.0016), t, 0.0006);
    const f = this.usbFicha = new THREE.Group(); G.add(f); this.caja(0.0098, 0.0095, 0.010, M.acero, V(0, 0.004, 0.004), f, 0.001); this.caja(0.0145, 0.0145, 0.026, M.negro, V(0, 0.004, 0.021), f, 0.003); this.cil(0.0035, 0.012, M.negro, V(0, 0.004, 0.039), f, 10).rotation.x = 1.57; f.visible = false;
    const z = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.034, 0.02), new THREE.MeshBasicMaterial({ visible: false })); z.position.z = 0.008; G.add(z); z.userData.accion = 'usb'; this.tocables.push(z);
  }

  notebook() { // sobre una bandeja enganchada a la escalera
    const M = this.M, G = this.nb = new THREE.Group(); G.position.set(0.46, GAB.y - 0.12, FRENTE + 0.12); G.rotation.y = -0.45; this.s.add(G); G.visible = false;
    this.caja(0.40, 0.012, 0.29, M.alu, V(0, -0.012, 0), G, 0.004); for (const x of [-0.17, 0.17]) this.entre(V(x, -0.015, -0.12), V(x * 0.4 - 0.1, -0.24, -0.16), 0.007, M.alu, G);
    this.caja(0.345, 0.018, 0.24, M.epoxi, V(0, 0.004, 0), G, 0.006);
    const tec = lienzo(690, 480, (g) => { g.fillStyle = '#26282b'; g.fillRect(0, 0, 690, 480); g.fillStyle = '#101113'; for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) g.fillRect(28 + c * 46, 28 + r * 46, 40, 40); g.fillRect(230, 300, 230, 130); });
    this.malla(new THREE.PlaneGeometry(0.34, 0.235).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tec, roughness: 0.6 }), V(0, 0.0135, 0), G, false);
    const tapa = new THREE.Group(); tapa.position.set(0, 0.012, -0.118); tapa.rotation.x = -0.32; G.add(tapa); this.caja(0.345, 0.225, 0.008, M.epoxi, V(0, 0.113, 0), tapa, 0.004);
    const c = this.nbC = document.createElement('canvas'); c.width = 960; c.height = 600; this.nbT = new THREE.CanvasTexture(c); this.nbT.colorSpace = THREE.SRGBColorSpace; this.nbT.anisotropy = 8;
    const pan = this.malla(new THREE.PlaneGeometry(0.325, 0.203), new THREE.MeshBasicMaterial({ map: this.nbT, toneMapped: false }), V(0, 0.115, 0.0045), tapa, false); pan.userData.accion = 'notebook'; this.nbP = pan; this.tocables.push(pan);
    // cable USB
    const u = V(CPM.x + this.usbPos[0], CPM.y + this.usbPos[1] + 0.004, FRENTE + 0.047);
    this.cableUsb = this.tubo([u, u.clone().add(V(0.002, -0.004, 0.03)), u.clone().add(V(0.03, -0.12, 0.09)), V(0.05, GAB.y + 0.04, FRENTE + 0.20), V(0.17, GAB.y - 0.13, FRENTE + 0.24), V(0.27, GAB.y - 0.135, FRENTE + 0.17), V(0.31, GAB.y - 0.108, FRENTE + 0.09)], 0.0026, M.cable, this.s, 70); this.cableUsb.visible = false;
  }

  escalera() { // extensible de fibra de vidrio: tramo inferior negro y naranja, superior naranja
    const G = this.esc = new THREE.Group(); this.s.add(G); const M = this.M, L = Math.hypot(ESC.tope, ESC.zPie - ESC.zTope) + 0.06, cor = 2.95;
    const lat = (x, a, b, m, z) => this.caja(0.026, b - a, 0.075, m, V(x, (a + b) / 2, z), G, 0.005);
    for (const s of [-1, 1]) { lat(s * 0.235, 0, cor, M.naranja, 0.0); this.caja(0.008, cor, 0.079, M.negro, V(s * 0.252, cor / 2, 0), G, 0.002); lat(s * 0.198, 1.35, L, M.naranja, -0.035); this.caja(0.06, 0.02, 0.11, M.goma, V(s * 0.235, -0.0, 0), G, 0.005); this.caja(0.07, 0.05, 0.10, M.alu, V(s * 0.22, cor - 0.05, -0.015), G, 0.004); }
    const n = Math.floor(L / ESC.paso); for (let i = 1; i <= n; i++) { const y = i * ESC.paso * 0.999, arr = y > cor; const e = this.cil(0.0165, arr || y > 1.4 ? 0.39 : 0.46, M.alu, V(0, y, arr || y > 1.4 ? -0.03 : 0), G, 12); e.rotation.z = Math.PI / 2; }
    this.entre(V(0.02, 0.3, 0.05), V(0.02, 3.0, 0.03), 0.005, new THREE.MeshStandardMaterial({ color: 0xd9c793, roughness: 1 }), G);
    this.escAng = Math.atan2(ESC.zPie - ESC.zTope, ESC.tope); G.position.set(0, 0.02, ESC.zPie); G.rotation.x = -this.escAng;
    this.sogaE = this.tubo([[-0.26, 3.52, zEscalera(3.52)], [-0.24, 3.52, -0.2], [0, 3.52, -0.23], [0.24, 3.52, -0.2], [0.26, 3.52, zEscalera(3.52)]], 0.007, new THREE.MeshStandardMaterial({ color: 0xd9c793, roughness: 1 }));
    this.ponerEscalera(0);
  }
  ponerEscalera(f) { // 0: acostada en el pasto, 1: apoyada en el poste
    const e = f * f * (3 - 2 * f), G = this.esc; G.position.set(1.25 * (1 - e), 0.06 - 0.04 * e, ESC.zPie + 0.9 * (1 - e)); G.rotation.set(-Math.PI / 2 * (1 - e) - this.escAng * e, 0, 0); G.rotation.z = -0.12 * (1 - e); this.sogaE.visible = f >= 1;
  }

  senales() {
    const G = this.senal = new THREE.Group(); this.s.add(G); const P = [[0, 0], [0.145, 0.022], [0.128, 0.035], [0.034, 0.70], [0.026, 0.715], [0, 0.715]].map((a) => new THREE.Vector2(...a));
    const t = lienzo(64, 512, (g) => { g.fillStyle = '#e8470d'; g.fillRect(0, 0, 64, 512); g.fillStyle = '#f3f1ea'; g.fillRect(0, 120, 64, 86); g.fillRect(0, 262, 64, 62); });
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, side: THREE.DoubleSide }), g = new THREE.LatheGeometry(P.slice(1), 28), base = new RoundedBoxGeometry(0.38, 0.035, 0.38, 2, 0.012), mb = new THREE.MeshStandardMaterial({ color: 0xd6430f, roughness: 0.7 });
    this.conos = [];
    for (const [x, z] of [[-4.75, -2.9], [-4.75, -13.0], [-1.15, 2.7], [1.35, 2.5], [-1.2, -2.0], [1.4, -2.1]]) { const c = new THREE.Group(); c.position.set(x, 0.03, z); this.malla(base, mb, V(0, 0, 0), c); this.malla(g, m, null, c); const o = new THREE.Mesh(SOMBRA.g, SOMBRA.m()); o.scale.set(0.62, 1, 0.62); o.position.y = -0.012; c.add(o); G.add(c); this.conos.push(c); }
    const ci = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, map: lienzo(512, 64, (q) => { q.fillStyle = '#f3c40d'; q.fillRect(0, 0, 512, 64); q.fillStyle = '#121212'; for (let i = -1; i < 9; i++) { q.beginPath(); q.moveTo(i * 64, 64); q.lineTo(i * 64 + 32, 64); q.lineTo(i * 64 + 64, 0); q.lineTo(i * 64 + 32, 0); q.fill(); } }) });
    ci.map.wrapS = THREE.RepeatWrapping; const tira = (a, b) => { const l = a.distanceTo(b), gg = new THREE.PlaneGeometry(l, 0.07, 14, 1), p = gg.attributes.position, u = gg.attributes.uv; for (let i = 0; i < p.count; i++) { const f = p.getX(i) / l + 0.5; p.setXYZ(i, a.x + (b.x - a.x) * f, 0.64 + p.getY(i) - Math.sin(Math.PI * f) * 0.09, a.z + (b.z - a.z) * f); u.setX(i, f * l / 0.55); } gg.computeVertexNormals(); this.malla(gg, ci, null, G); };
    const K = this.conos.map((c) => c.position); tira(K[2], K[4]); tira(K[4], K[5]); tira(K[5], K[3]);
    G.visible = false;
  }

  pertiga() { // telescópica
    const G = this.per = new THREE.Group(); this.s.add(G); const M = this.M, am = new THREE.MeshStandardMaterial({ color: 0xf1b90b, roughness: 0.35 });
    this.perT = [0.019, 0.0165, 0.014, 0.012].map((r, i) => { const o = new THREE.Group(); G.add(o); this.cil(r, 1.75, am, V(0, 0.875, 0), o, 14); this.cil(r + 0.003, 0.05, M.negro, V(0, 1.73, 0), o, 14); return o; });
    const c = this.perC = new THREE.Group(); G.add(c); this.cil(0.012, 0.08, M.negro, V(0, 0.03, 0), c, 12); this.malla(new THREE.TorusGeometry(0.022, 0.005, 8, 18, 4.6), M.acero, V(0.0, 0.095, 0), c).rotation.z = 2.4;
    this.extender(0); G.position.set(-0.55, 0.05, 0.35); G.rotation.set(-0.12, 0, 0.08); G.visible = false;
  }
  extender(f) { this.perL = 1.75 + 3 * 1.62 * f; this.perT.forEach((o, i) => { o.position.y = i * 1.62 * f; }); this.perC.position.y = this.perL; }

  // ----- pantalla LCD (aspecto de matriz de puntos) -----
  dibujarLcd() { // distribución y marco según la foto del instructivo y las figuras 37 y 38 del manual
    const g = this.lcdC.getContext('2d'), M = 20, W = 720, H = 188, c = this.c, vivo = c.energia !== 'off' && c.habilitado, fondo = '#7fc400';
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = vivo ? '#a4f000' : '#c3c9bd'; g.fillRect(0, 0, 760, 228); g.translate(M, M); g.fillStyle = vivo ? fondo : '#b6bcb0'; g.fillRect(0, 0, W, H); this.lcdM.emissiveIntensity = vivo ? 0.8 : 0; this.lcdM.color.setScalar(vivo ? 0.16 : 1);
    if (vivo) {
      const tin = `rgba(14,30,0,${0.55 + 0.45 * c.contraste})`; g.fillStyle = g.strokeStyle = tin; g.textBaseline = 'middle';
      const F = (z, w = 700) => (g.font = `${w} ${z}px "Courier New", "Liberation Mono", monospace`), linea = (y) => g.fillRect(0, y, W, 3);
      const puerta = () => { g.fillRect(676, 4, 16, 28); g.lineWidth = 3; g.strokeRect(676, 4, 24, 28); g.fillRect(702, 9, 14, 3); g.fillRect(708, 4, 3, 13); };
      const llave = () => { g.lineWidth = 5; g.beginPath(); g.arc(698, 8, 8, 0.2, Math.PI - 0.2); g.stroke(); g.fillRect(695, 14, 6, 20); };
      const tit = (t, icono = puerta) => { F(31); g.textAlign = 'center'; g.fillText(t, W / 2, 19, 560); linea(38); this.tel(g, 28, 18, 30, tin); g.fillStyle = g.strokeStyle = tin; icono(); };
      if (c.energia === 'arrancando' || c.energia === 'apagando') {
        const ini = c.energia === 'arrancando'; tit(ini ? 'RC5_4' : 'MMI notificación'); F(27); g.textAlign = 'center'; g.fillText(ini ? 'Iniciando el sistema...' : 'Apagando el control...', W / 2, 82);
        g.lineWidth = 3; g.strokeRect(110, 116, 500, 26); g.fillRect(115, 121, 490 * Math.min(1, c.t / (ini ? 30 : 4)), 16);
      } else if (c.aviso) {
        tit(c.aviso.titulo); F(26); g.textAlign = 'center'; const L = []; let l = ''; for (const w of c.aviso.texto.split(' ')) { if ((l + ' ' + w).length > 38) { L.push(l); l = w; } else l = l ? l + ' ' + w : w; } L.push(l);
        L.forEach((q, i) => g.fillText(q, W / 2, 98 + (i - (L.length - 1) / 2) * 30)); linea(157);
        g.fillRect(0, 160, W / 2, 28); g.fillText('Cancelar', W * 0.75, 175); g.fillStyle = fondo; g.fillText('OK', W / 4, 175);
      } else {
        const m = c.menu(), n = 4, d = Math.max(0, Math.min(c.sel - 1, m.filas.length - n)), donde = c.pantalla.at(-1); tit(m.titulo, donde === 'ajustes' ? llave : puerta);
        F(25); m.filas.slice(d, d + n).forEach((f, i) => { const y = 56 + i * 29, act = donde !== 'inicio' && d + i === c.sel; g.fillStyle = tin; if (act) { g.fillRect(0, y - 14, W - 18, 28); g.fillStyle = fondo; } const [a, b] = f.split('|'); g.textAlign = 'left'; g.fillText(a, 8, y, b ? 430 : 685); if (b) { g.textAlign = 'right'; g.fillText(b, W - 26, y, 270); } });
        g.fillStyle = tin; if (donde !== 'inicio') { g.fillRect(W - 8, 41, 3, 119); g.fillRect(W - 12, 43 + 104 * c.sel / Math.max(1, m.filas.length - 1), 11, 11); }
        linea(160); F(23); g.textAlign = 'center'; const h = new Date(), k = (o) => h.toLocaleDateString('es-PY', o).replace('.', ''), dd = (v) => String(v).padStart(2, '0');
        g.fillText(`${k({ weekday: 'short' })} ${h.getDate()} ${k({ month: 'short' })} ${h.getFullYear()} ${dd(h.getHours() % 12 || 12)}:${dd(h.getMinutes())}:${dd(h.getSeconds())} ${h.getHours() < 12 ? 'am' : 'pm'}`, W / 2, 176);
      }
      g.fillStyle = 'rgba(127,196,0,.28)'; for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 0.8, H); for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 0.8);
    }
    this.lcdT.needsUpdate = true;
  }

  dibujarNotebook() {
    const g = this.nbC.getContext('2d'), c = this.c, m = c.mediciones(), W = 960, H = 600; g.fillStyle = '#e9ecef'; g.fillRect(0, 0, W, H); g.fillStyle = '#0c6b45'; g.fillRect(0, 0, W, 46); g.fillStyle = '#fff'; g.font = '700 24px Arial'; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillText(`TELARM (simulado)   ETC ${NUMERO}`, 18, 24); const con = c.usb && c.activo; g.textAlign = 'right'; g.fillText(con ? 'Conectado por USB' : 'Sin conexión', W - 18, 24); g.textAlign = 'left'; g.fillStyle = '#222';
    if (!con) { g.font = '26px Arial'; g.textAlign = 'center'; g.fillText(c.usb ? 'El control no responde. ¿Está encendido?' : 'Conecte el cable USB al panel del gabinete', W / 2, H / 2); this.nbT.needsUpdate = true; return; }
    const fila = (a, b, x, y, col = '#222') => { g.fillStyle = '#666'; g.font = '20px Arial'; g.fillText(a, x, y); g.fillStyle = col; g.font = '700 22px Arial'; g.fillText(b, x + 190, y); };
    g.fillStyle = '#fff'; g.fillRect(16, 60, 454, 300); g.fillRect(486, 60, 458, 300); g.fillRect(16, 374, 928, 212); g.fillStyle = '#0c6b45'; g.font = '700 22px Arial'; g.fillText('Estado', 32, 84); g.fillText('Mediciones', 502, 84); g.fillText('Registro de eventos', 32, 398);
    [['Posición', c.gancho ? 'Abierto y bloqueado' : c.cerrado ? 'Cerrado' : 'Abierto', c.cerrado ? '#c21820' : '#0b8a2a'], ['Modo', c.modo === 'L' ? 'Local' : 'Remoto'], ['Protección', c.prot ? 'ON' : 'OFF'], ['Falla a tierra', c.ef ? 'ON' : 'OFF'], ['Religamento', c.ar ? 'ON' : 'OFF'], ['Línea viva', c.hl ? 'ON' : 'OFF'], ['Grupo activo', String(c.grupo)]].forEach(([a, b, k], i) => fila(a, b, 32, 120 + i * 34, k));
    [['Ia', m.Ia.toFixed(1) + ' A'], ['Ib', m.Ib.toFixed(1) + ' A'], ['Ic', m.Ic.toFixed(1) + ' A'], ['Uab', m.Uab.toFixed(2) + ' kV'], ['Ubc', m.Ubc.toFixed(2) + ' kV'], ['Uca', m.Uca.toFixed(2) + ' kV'], ['Frecuencia', m.f.toFixed(2) + ' Hz']].forEach(([a, b], i) => fila(a, b, 502, 120 + i * 34));
    g.font = '19px Arial'; g.fillStyle = '#333'; c.eventos.slice(0, 5).forEach((e, i) => g.fillText(e.h.toLocaleTimeString('es-PY', { hour12: false }) + '   ' + e.texto, 32, 432 + i * 31)); this.nbT.needsUpdate = true;
  }

  refrescar() {
    const l = this.c.luces(); for (const k in this.led) { const o = this.led[k]; o.m.emissiveIntensity = l[k] ? (o.c === 'a' ? 1.25 : 1.3) : 0; o.m.color.set(l[k] ? (o.c === 'a' ? 0x6a4a10 : 0x4a1a10) : 0x3a3534); o.h.visible = !!l[k]; }
    this.dibujarLcd(); if (this.nb.visible) this.dibujarNotebook();
  }

  avanzar(dt) {
    const a = this.anim, c = this.c, ir = (v, o, k) => v + (o - v) * Math.min(1, dt * k);
    a.puerta = ir(a.puerta, c.puerta ? 1 : 0, 4); this.puerta.rotation.y = -a.puerta * 2.25; this.pi.visible = a.puerta > 0.01; this.tiraLed.visible = a.puerta > 0.05; this.luzGab.intensity = a.puerta * 0.035; this.candado.visible = a.puerta < 0.4;
    a.gancho = ir(a.gancho, c.gancho ? 1 : 0, 9); this.ganMovil.position.y = -0.075 * a.gancho;
    a.usb = ir(a.usb, c.usbTapa ? 1 : 0, 8); this.usbTapa.rotation.x = -a.usb * 2.6;
    a.cable = ir(a.cable, c.usb ? 1 : 0, 6); this.usbFicha.visible = a.cable > 0.03; this.usbFicha.position.z = 0.05 * (1 - a.cable); this.cableUsb.visible = a.cable > 0.85;
    for (const k in this.tmP) { a.tm[k] = ir(a.tm[k], c.tm[k] ? 1 : -1, 16); this.tmP[k].pal.rotation.x = -a.tm[k] * 0.62; }
    for (const id in this.bot) { const b = this.bot[id]; if (b.t > 0) { b.t -= dt; } b.mv.position.z = ir(b.mv.position.z, b.t > 0 ? -0.0014 : 0, 30); }
    const t = this.texInd[c.cerrado ? 1 : 0]; if (this.ind.material.map !== t) { this.ind.material.map = this.ind.material.emissiveMap = t; }
  }
  posBoton(id) { const b = this.bot[id]; return V(CPM.x + b.x, CPM.y + b.y, FRENTE + 0.0045); }
  posTM(k) { const p = this.tmP[k].pos; return V(p.x, GAB.y + p.y, FRENTE + p.z); }
  posUsb() { return V(CPM.x + this.usbPos[0], CPM.y + this.usbPos[1], FRENTE + 0.02); }
}
