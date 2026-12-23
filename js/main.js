import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Mundo } from './mundo.js';
import { Equipo, GAB, CPM, FRENTE, NUMERO, zEscalera } from './equipo.js';
import { Operador, OJO, PIE_ARRIBA } from './operador.js';
import { Control } from './control.js';
import { Sonido } from './sonido.js';
import { AZAR, CONTESTA, COMPANERO_ESCALERA, ADELANTE, PROCEDA, ORDEN_LIBRE, RADIO, respuesta } from './frases.js';
import { Demo } from './demo.js';
import * as telarm from './telarm.js';
import { SEGURIDAD, MISIONES, AYUDA_BOTON, comoSeguir } from './misiones.js';

const $ = (i) => document.getElementById(i), V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRUEBA = new URLSearchParams(location.search).has('prueba');
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const esperar = (s) => new Promise((r) => { tareas.push({ t: s, r }); }), tareas = [];

// ---------- preferencias ----------
const CAL = { alta: { sombra: 4096, matas: 3400, post: true, px: 2 }, media: { sombra: 2048, matas: 1700, post: false, px: 1.5 }, movil: { sombra: 1024, matas: 700, post: false, px: 1.7 }, baja: { sombra: 1024, matas: 500, post: false, px: 1.15 } };
const guardado = (() => { try { return JSON.parse(localStorage.getItem('etc-sim') || '{}'); } catch { return {}; } })();
const prefs = Object.assign({ calidad: 'auto', ayudas: true, teclas: true, puntos: {} }, guardado);
const guardar = () => { try { localStorage.setItem('etc-sim', JSON.stringify(prefs)); } catch { /* sin almacenamiento */ } };
const tactil = matchMedia('(pointer:coarse)').matches; if (tactil) document.body.classList.add('tactil');
let nivel = PRUEBA ? 'media' : prefs.calidad === 'auto' ? (tactil ? 'movil' : 'alta') : prefs.calidad;

// ---------- escena ----------
const lienzo = $('lienzo');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: PRUEBA }); }
catch { $('cargaTxt').textContent = 'Este navegador no puede mostrar gráficos 3D (WebGL). Probá con Chrome o Edge actualizados.'; throw new Error('sin WebGL'); }
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.03, 900);
const control = new Control(), son = new Sonido(), mundo = new Mundo(renderer, scene, CAL[nivel]), op = new Operador(scene), comp = new Operador(scene, 'companero'); let eq, composer;

function armarPost() {
  composer?.dispose(); composer = null; if (!CAL[nivel].post) return;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, cam)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.16, 0.55, 1.6)); composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.59,.11));
      c=mix(vec3(l),c,.90);c=mix(c,c*c*(3.-2.*c),.22);c*=mix(vec3(.97,.99,1.03),vec3(1.03,1.0,.955),smoothstep(.1,.8,l));vec2 d=u-.5;c*=1.-dot(d,d)*.42;gl_FragColor=vec4(c,1.);}` }));
}
function medir() {
  const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio || 1, CAL[nivel].px); renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer?.setPixelRatio(r); composer?.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
}
addEventListener('resize', medir); addEventListener('orientationchange', () => { for (const t of [80, 350, 800]) setTimeout(medir, t); }); visualViewport?.addEventListener('resize', medir);

// el sonido queda siempre activado: arranca con el primer toque y se retoma al volver a la página
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(e, () => son.iniciar(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => son.seguir()); addEventListener('pageshow', () => son.seguir());

// ---------- celular: pantalla completa ----------
const raizDoc = document.documentElement, pedirPant = raizDoc.requestFullscreen || raizDoc.webkitRequestFullscreen, instalada = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone;
const puedePant = tactil && !instalada && !!pedirPant && (document.fullscreenEnabled || document.webkitFullscreenEnabled), enPant = () => document.fullscreenElement || document.webkitFullscreenElement;
async function pantallaCompleta() { try { if (enPant()) { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; } await pedirPant.call(raizDoc, { navigationUI: 'hide' }); } catch { /* el navegador no lo permite */ } medir(); }
function prepararCelular() { // sin pantalla completa en el navegador (iPhone), se explica cómo abrirlo desde el ícono
  if (!tactil) return; $('btnPant').hidden = !puedePant; $('btnPant').onclick = pantallaCompleta; $('notaIos').hidden = puedePant || instalada || !/iPhone/.test(navigator.userAgent);
}

// ---------- estado del juego ----------
const J = {
  lugar: 'menu', ocupado: false, mision: null, libre: false, paso: 0, tPaso: 0, errores: [], t0: 0, vistas: new Set(), hechos: [], seg: new Set(), foco: 'menu', enJuego: false,
  c: control, visto: (v) => J.vistas.has(v), hubo: (ev, d) => J.hechos.some((h) => h[0] === ev && (d === undefined || h[1] === d)),
};

// ---------- compañero ----------
const COMP = V(-0.70, 0, 2.02), RIEL = V(-0.235, 1.22, zEscalera(1.22) + 0.03);
function companero(dt) { // sostiene la escalera cuando el operador sube y lo sigue con la mirada
  comp.g.position.copy(COMP); comp.g.rotation.y = Math.PI / 2 + 0.25; const sube = ['subiendo', 'arriba', 'bajando'].includes(J.lugar);
  if (sube) comp.estirar('L', RIEL, 'agarre'); else comp.soltar('L'); comp.avanzar(dt); comp.mira += ((J.lugar === 'menu' ? 0 : 1) - comp.mira) * Math.min(1, dt * 3);
  comp.foco.lerp(sube ? V(0, op.alt + 1.2, op.g.position.z) : op.g.position.clone().setY(1.55), Math.min(1, dt * 3)); comp.mirarA(comp.foco, comp.mira);
}
function verCompanero(si) { comp.g.visible = si; comp.sombra.visible = si; }

// ---------- cámara ----------
const C = { yaw: 0.6, pit: 0.12, dist: 5, foco: V(0, 1.2, 1), pos: V(4, 2, 8), mira: V(0, 3, 0), fov: 50, fpYaw: 0, fpPit: 0, zoom: 1, corte: true, vel: 5 };
const dir = V(), des = V(), mir = V();
function planoSeg(f) { // encuadres de la lista de seguridad: [posición, mirada, fov]
  const p = op.g.position; return {
    cuerpo: [V(p.x + 0.75, 1.45, p.z + 2.5), V(p.x + 0.3, 1.08, p.z), 42], cabeza: [V(p.x + 0.42, 1.72, p.z + 1.05), V(p.x + 0.12, 1.68, p.z), 34], manos: [V(p.x + 0.5, 1.2, p.z + 1.5), V(p.x + 0.12, 0.95, p.z), 38], companero: [V(-1.75, 1.55, 4.75), V(COMP.x, 1.12, COMP.z), 40], llave: [V(p.x + 0.62, 1.10, p.z + 0.95), V(p.x + 0.13, 0.93, p.z + 0.1), 30], pies: [V(p.x + 0.7, 0.75, p.z + 1.45), V(p.x + 0.15, 0.12, p.z), 38],
    movil: [V(-1.6, 1.9, -1.2), V(-3.6, 0.8, -7), 46], zona: [V(1.6, 3.4, 6.2), V(-2.2, 0.4, -5), 52], escalera: [V(4.6, 2.2, 5.4), V(1.1, 2.3, 0.6), 50], pertiga: [V(-1.9, 1.7, 3.6), V(-0.1, 1.2, 0.2), 42],
  }[f];
}
function enPrimera() { return ['indicador', 'numero', 'gancho'].includes(J.lugar) || (op.primera && J.lugar === 'arriba') || (op.primera && J.lugar === 'suelo'); }
function camara(dt) {
  let fov = 50, k = C.vel; const asp = cam.aspect;
  if (J.foco === 'menu') { const a = 0.75 + Math.sin(mundo.reloj.value * 0.05) * 0.35; des.set(Math.sin(a) * 9.4, 2.3 + Math.sin(mundo.reloj.value * 0.07) * 0.5, Math.cos(a) * 9.4); mir.set(asp > 1 ? -3.4 : 0, 3.7, -0.5); fov = asp > 1 ? 50 : 66; k = 1.5; }
  else if (J.foco.startsWith('seg:')) { const p = planoSeg(J.foco.slice(4)); des.copy(p[0]); mir.copy(p[1]); fov = p[2] * (asp < 1 ? 1.45 : 1); const lado = asp > 1 ? 0.13 : 0; dir.copy(mir).sub(des); const l = dir.length(); mir.add(V(-dir.z, 0, dir.x).normalize().multiplyScalar(l * lado)); if (asp <= 1) mir.y -= l * 0.24; k = 3.2; }
  else if (J.lugar === 'numero') { des.set(1.75, 1.72, 0.25); mir.set(0.15, 2.0, 0); fov = 46 / C.zoom; }
  else if (J.lugar === 'indicador' || J.lugar === 'gancho') { des.set(op.g.position.x, 1.70, op.g.position.z); mir.copy(J.lugar === 'indicador' ? eq.indPos : eq.ganPos); if (J.lugar === 'gancho') mir.y -= 0.12; fov = (J.lugar === 'indicador' ? 9.5 : 15) / C.zoom * (asp < 1 ? 1.5 : 1); k = 4; }
  else if (op.primera && J.lugar === 'arriba') {
    let nbX, nbY, nbW; const chico = asp < 1 || innerHeight < 520, tm = J.vista === 'tm', nb = J.vista === 'nb'; des.copy(OJO); if (tm) des.set(-0.10, GAB.y + 0.40, FRENTE + 0.44); if (nb) { [nbX, nbY, nbW] = chico ? telarm.foco(control.telarm) : [560, 420, 1365]; if (chico) { nbW = Math.max(nbW, 330 * asp); if (asp > 1) nbY -= 30; } nbX = (nbX / telarm.AN - 0.5) * 0.325; nbY = (0.5 - nbY / telarm.AL) * 0.183; eq.nbP.localToWorld(des.set(nbX, nbY, 0.42)); } // de frente a la pantalla; en el celular se acerca a la parte que se usa
    if (nb) eq.nbP.localToWorld(mir.set(nbX, nbY, 0)); else if (tm) mir.set(-0.11, GAB.y + 0.215, FRENTE); else mir.set(CPM.x, CPM.y - 0.006, FRENTE); const cand = J.vista === 'candado'; if (cand) mir.copy(eq.posCandado()).y -= 0.02; else if (!control.puerta) mir.set(0, GAB.y + 0.45, FRENTE);
    const need = tm ? 0.24 : nb ? nbW / telarm.AN * 0.325 * 1.06 / 0.84 : 0.262; fov = control.puerta ? Math.max(tm ? 32 : nb ? (chico ? 5 : 30) : 37, 2 * Math.atan(need / 2 / 0.5 / asp) * 57.3) : cand ? (asp < 1 ? 26 : 17) : Math.max(62, 40 / asp); fov /= C.zoom; k = 7;
  } else if (op.primera && J.lugar === 'suelo') { des.copy(op.ojos()); mir.copy(des).add(V(Math.sin(op.g.rotation.y), 0, Math.cos(op.g.rotation.y))); fov = 62 / C.zoom; k = 18; }
  else {
    const p = op.g.position, sube = J.lugar !== 'suelo'; C.foco.lerp(V(p.x, p.y + (sube ? 1.35 : 1.25) + 0.36 * limitar((2.3 - C.dist) / 1.5, 0, 1), p.z), Math.min(1, dt * 8)); const d = C.dist * (asp < 1 ? 1.25 : 1), cp = Math.cos(C.pit);
    des.set(C.foco.x + Math.sin(C.yaw) * cp * d, Math.max(0.35, C.foco.y + Math.sin(C.pit) * d), C.foco.z + Math.cos(C.yaw) * cp * d); mir.copy(C.foco); k = 9;
  }
  if (enPrimera() && J.foco === '') { // giro de la mirada con el arrastre
    dir.copy(mir).sub(des); const l = dir.length(), y = Math.atan2(dir.x, dir.z) + C.fpYaw, p = limitar(Math.asin(dir.y / l) + C.fpPit, -1.45, 1.5); mir.set(des.x + Math.sin(y) * Math.cos(p) * l, des.y + Math.sin(p) * l, des.z + Math.cos(y) * Math.cos(p) * l);
  }
  const f = C.corte ? 1 : 1 - Math.exp(-dt * k); C.corte = false; C.pos.lerp(des, f); C.mira.lerp(mir, f); C.fov += (fov - C.fov) * f; cam.position.copy(C.pos); cam.lookAt(C.mira);
  // celular en horizontal: la imagen se corre a la derecha para que los botones no tapen el equipo
  const cor = asp > 1 && innerHeight < 520 && J.enJuego && J.lugar === 'arriba' && op.primera && !demo.activo ? { tm: 0.2, nb: 0.2 }[J.vista] ?? 0.07 : 0; C.cor = (C.cor || 0) + (cor - (C.cor || 0)) * f;
  if (C.cor > 0.002) cam.setViewOffset(innerWidth, innerHeight, -C.cor * innerWidth, 0, innerWidth, innerHeight); else if (cam.view?.enabled) cam.clearViewOffset(); if (Math.abs(cam.fov - C.fov) > 0.01) { cam.fov = C.fov; cam.updateProjectionMatrix(); }
  // en primera persona se oculta la cabeza recién cuando la cámara llegó
  const cerca = op.h && C.pos.distanceTo(op.ojos()) < 0.42 && enPrimera(); if (cerca !== op.fpOculta) { op.fpOculta = cerca; const q = op.primera; op.primera = cerca; op.vestir(); op.primera = q; }
}
function mirarCentro() { C.fpYaw = C.fpPit = 0; C.zoom = 1; }

// ---------- avisos y radio ----------
function aviso(t, cl = '') { const d = document.createElement('div'); d.textContent = t; d.className = cl; $('avisos').append(d); while ($('avisos').children.length > 3) $('avisos').firstChild.remove(); setTimeout(() => d.remove(), 4200); }
const ocultar = {}; // cada voz muestra su texto: el Centro como subtítulo, las personas en un globo
function hablar(quien, t, extra = '') {
  son.decir(quien, t, (dur) => {
    const d = $({ centro: 'subt', operador: 'dichoOp', companero: 'dichoComp' }[quien]); if (quien === 'centro') { d.firstChild.textContent = 'Centro de Operación, por radio'; d.lastChild.textContent = t + extra; } else { d.textContent = t; d.classList.toggle('largo', t.length > 26); (quien === 'operador' ? op : comp).hablar(Math.max(0.4, dur - 0.3)); }
    d.hidden = true; void d.offsetWidth; d.hidden = false; ubicarGlobos(); clearTimeout(ocultar[quien]); ocultar[quien] = setTimeout(() => { d.hidden = true; }, dur * 1000 + (quien === 'centro' ? 1800 : 900));
  });
}
const radio = (t, extra) => hablar('centro', t, extra);
let turnoRadio = 0;
function porRadio(t, resp, extra) { // en el terreno el operador se lleva la radio a la boca mientras habla con el Centro
  const n = ++turnoRadio, suelo = ['suelo', 'numero', 'indicador'].includes(J.lugar) && op.epp.radio && J.enJuego; let antes = null;
  if (suelo) { if (J.lugar !== 'suelo') { volverAlSuelo(); acciones(); } op.tomarRadio(); if (!op.primera) { antes = [C.dist, C.pit]; verDeFrente(); } son.pausa(0.95); }
  hablar('operador', t); if (resp) radio(resp, extra);
  son.cola.then(() => { if (n !== turnoRadio) return; op.guardarRadio(); if (antes && J.lugar === 'suelo') [C.dist, C.pit] = antes; });
}
function verDeFrente() { // busca un lugar despejado para la cámara, delante del operador
  const p = op.g.position, r = op.g.rotation.y, d = 2.5; C.pit = 0.06; C.dist = d;
  C.yaw = r + ([-0.6, 0.6, -0.95, 0.95, -1.4, 1.4, 0.1].find((a) => [0.5, 1].every((k) => !choca(p.x + Math.sin(r + a) * d * k, p.z + Math.cos(r + a) * d * k))) ?? -0.6);
}
function callar() { son.callar(); for (const i of ['subt', 'dichoOp', 'dichoComp']) $(i).hidden = true; }
const pg = V();
function ubicarGlobos() { // el globo sigue la cabeza; con la vista propia queda abajo, sobre la barra
  for (const [i, p, propio] of [['dichoOp', op, enPrimera()], ['dichoComp', comp, op.primera && J.lugar === 'arriba']]) {
    const d = $(i); if (d.hidden || !p.h) continue; const w = d.offsetWidth, h = d.offsetHeight; let x = innerWidth / 2, y = innerHeight - 96, ver = true; if (propio && J.lugar === 'arriba' && innerWidth > 1000) { x = innerWidth * 0.18; y = innerHeight * (p === comp ? 0.8 : 0.55); }
    if (propio && J.lugar === 'arriba' && innerHeight < 520 && innerWidth > innerHeight) { x = innerWidth * 0.84; y = innerHeight * (p === comp ? 0.88 : 0.62); }
    if (!propio) { p.h.Head.getWorldPosition(pg); pg.y += 0.32; pg.project(cam); ver = pg.z < 1; x = (pg.x + 1) / 2 * innerWidth; y = (1 - pg.y) / 2 * innerHeight - 22; if (!ver) { x = innerWidth / 2; y = innerHeight - 180; } }
    d.style.transform = `translate(${limitar(x - w / 2, 8, innerWidth - w - 8)}px,${limitar(y - h, 8, innerHeight - h - 30)}px)`;
  }
}
let ultima = ''; function fraseAzar() { let t; do t = AZAR[Math.floor(Math.random() * AZAR.length)]; while (t === ultima); ultima = t; callar(); hablar('operador', t); if (CONTESTA[t] && comp.g.visible) hablar('companero', CONTESTA[t]); }
function fraseRadio(f) {
  let t = f.t, r = f.r; callar(); if (f.pide) { if (J.libre) J.orden = ORDEN_LIBRE.find((o) => o.cerrado === control.cerrado); r = J.orden?.orden || ADELANTE; } if (f.repite) { if (J.orden) t = J.orden.repite[J.orden.bien]; else r = ADELANTE; }
  hablar('operador', t); if (f.si && !f.si(control)) { r = f.no; if (J.mision) error('Informaste por radio un estado que no coincide con el equipo.'); } hablar('centro', r);
}
const boton = (t, f, cl = '') => { const b = document.createElement('button'); b.textContent = t; b.className = cl; b.onclick = f; return b; };
function modal(armar) { const m = $('modal'), t = m.firstElementChild; t.replaceChildren(); armar(t); m.hidden = false; t.querySelector('button')?.focus({ preventScroll: true }); }
const cerrarModal = () => { $('modal').hidden = true; };
const el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; };

// ---------- movimiento ----------
const T = { obj: null, r: null, via: [] };
const choca = (x, z) => (Math.abs(x) < 0.62 && z > -0.55 && z < 2.45) ? 'escalera' : comp.g.visible && Math.hypot(x - COMP.x, z - COMP.z) < 0.5 ? 'companero' : (x > -5.45 && x < -3.05 && z > -10.9 && z < -4.7) ? 'movil' : x < -5.35 ? 'ruta' : (x > 4.8 || Math.abs(z) > 24) ? 'borde' : null;
function caminarA(x, z, giro) {
  return new Promise((r) => {
    const p = op.g.position, via = []; let cruza = false; for (let i = 1; i < 30; i++) { const f = i / 30; if (choca(p.x + (x - p.x) * f, p.z + (z - p.z) * f) === 'escalera') cruza = true; }
    if (cruza) { const s = (p.x + x) >= 0 ? 1 : -1; via.push(V(s * 1.0, 0, p.z > 1 ? 2.2 : -0.7)); if ((p.z > 1) !== (z > 1)) via.push(V(s * 1.0, 0, z > 1 ? 2.3 : -0.8)); }
    via.push(V(x, 0, z)); T.via = via; T.giro = giro; T.r = r;
  });
}
const teclas = {}, pal = { x: 0, y: 0 };
function mover(dt) {
  const p = op.g.position; let vx = 0, vz = 0, v = 0;
  if (T.via.length) { const o = T.via[0]; vx = o.x - p.x; vz = o.z - p.z; const d = Math.hypot(vx, vz); if (d < 0.06 + (T.via.length > 1 ? 0.2 : 0)) { T.via.shift(); if (!T.via.length) { p.x = o.x; p.z = o.z; T.fin = true; } } else { v = Math.min(1.7, 0.5 + d * 1.6); vx /= d; vz /= d; } }
  else if (T.fin) { v = 0; if (T.giro == null || Math.abs(girar(T.giro, dt)) < 0.04) { T.fin = false; const r = T.r; T.r = null; r?.(); } }
  else if (J.lugar === 'suelo' && !J.ocupado && J.foco === '') {
    const ix = (teclas.d || teclas.arrowright ? 1 : 0) - (teclas.a || teclas.arrowleft ? 1 : 0) + pal.x, iy = (teclas.w || teclas.arrowup ? 1 : 0) - (teclas.s || teclas.arrowdown ? 1 : 0) + pal.y, m = Math.hypot(ix, iy);
    if (m > 0.12) { const y = Math.atan2(cam.position.x - C.mira.x, cam.position.z - C.mira.z), s = Math.sin(y), c = Math.cos(y); vx = (ix * c - iy * s) / m; vz = (-ix * s - iy * c) / m; v = Math.min(1, m) * (teclas.shift ? 2.6 : 1.6); }
  }
  if (v) {
    const nx = p.x + vx * v * dt, nz = p.z + vz * v * dt, ch = T.via.length ? null : choca(nx, nz);
    if (!ch) { p.x = nx; p.z = nz; } else { if (!choca(nx, p.z)) p.x = nx; else if (!choca(p.x, nz)) p.z = nz; if (ch === 'ruta' && !J.avRuta) { J.avRuta = true; aviso('No invadas la calzada. Quedate dentro de la zona señalizada.', 'mal'); setTimeout(() => { J.avRuta = false; }, 6000); } }
    if (!op.primera || T.via.length) girar(Math.atan2(vx, vz), dt); J.pasoT = (J.pasoT || 0) + v * dt; if (J.pasoT > 0.72) { J.pasoT = 0; son.paso(); }
  }
  op.vel += (v - op.vel) * Math.min(1, dt * 10);
}
function girar(a, dt) { let d = (a - op.g.rotation.y) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; op.g.rotation.y += d * Math.min(1, dt * 8); return d; }

// ---------- acciones ----------
async function hacer(f) { if (J.ocupado) return; J.ocupado = true; acciones(); try { await f(); } finally { J.ocupado = false; acciones(); } }
function volverAlSuelo() { J.lugar = 'suelo'; mirarCentro(); op.soltar('R'); op.soltar('L'); }
async function irNumero() { if (J.perF != null) await dejarPertiga(); volverAlSuelo(); await caminarA(1.75, 0.25, -Math.PI / 2 - 0.1); J.lugar = 'numero'; mirarCentro(); await esperar(0.9); J.vistas.add('numero'); aviso(`Número del poste: ${NUMERO}`, 'bien'); }
async function irIndicador() { if (J.perF != null) await dejarPertiga(); volverAlSuelo(); await caminarA(0.95, -2.9, -0.38); J.lugar = 'indicador'; mirarCentro(); await esperar(1.6); J.vistas.add('indicador'); }
async function irGancho() { volverAlSuelo(); eq.extender(0); await caminarA(0.55, -2.35, -0.35); J.lugar = 'gancho'; mirarCentro(); J.perF = 0; for (let i = 0; i < 24; i++) { J.perF = (i + 1) / 24; await esperar(0.05); } }
async function usarGancho(abajo) {
  if (control.gancho === abajo) return; J.perToca = 1; await esperar(0.55); son.metal(); control.moverGancho(abajo); await esperar(0.5); J.perToca = 0;
}
async function dejarPertiga() { for (let i = 24; i > 0; i--) { J.perF = (i - 1) / 24; await esperar(0.03); } J.perF = null; volverAlSuelo(); }
async function subir() {
  if (J.perF != null) await dejarPertiga(); volverAlSuelo(); await caminarA(0.62, 2.62, Math.PI); await caminarA(0, 2.48, Math.PI); if (!J.hablo) { J.hablo = true; hablar('companero', COMPANERO_ESCALERA); } J.lugar = 'subiendo'; op.modo = 'escalera'; C.yaw = 0.95; C.pit = 0.05; C.dist = 4.2;
  let ult = 0; while (op.alt < PIE_ARRIBA) { const dt = await esperar(0); op.alt = Math.min(PIE_ARRIBA, op.alt + dt * 0.62); const e = Math.floor(op.alt / 0.305); if (e !== ult) { ult = e; son.escalon(); } }
  op.correa.visible = true; son.metal(); J.lugar = 'arriba'; J.vista = 'panel'; mirarCentro(); C.yaw = 0.8; C.pit = 0.12; C.dist = 2.6; op.primera = true; botonVista();
}
async function bajar() {
  op.primera = false; botonVista(); op.vestir(); op.soltar('R'); J.lugar = 'bajando'; op.correa.visible = false; C.yaw = 0.95; C.dist = 4.6; let ult = 99; while (op.alt > 0) { const dt = await esperar(0); op.alt = Math.max(0, op.alt - dt * 0.7); const e = Math.floor(op.alt / 0.305); if (e !== ult) { ult = e; son.escalon(); } }
  op.modo = 'suelo'; op.g.position.set(0, 0, 2.48); op.alt = 0; J.lugar = 'suelo'; await caminarA(1.0, 2.75, 0.4);
}
let tapQ = 0;
async function tocar(p, f, t = 0.30) { const id = ++tapQ; const izq = false; op.estirar(izq ? 'L' : 'R', p); await esperar(t); f(); await esperar(0.34); if (id === tapQ) op.soltar('R'); }
const VER_PC = 'Primero mirá los eventos: tocá “Ver computadora”.';
// abre o cierra el candado: la mano mete la llave, la gira y la saca
async function moverCandado(cerrar) {
  J.vista = 'candado'; mirarCentro(); eq.moverLlave(0.99, 0); const mano = () => { op.estirar('R', eq.posCandado().add(V(-0.002, eq.llave.position.y - 0.034, 0.002))); }, pasos = async (n, f) => { for (let i = 1; i <= n; i++) { f(i / n); mano(); await esperar(0.035); } };
  mano(); await esperar(0.55); await pasos(9, (k) => eq.moverLlave(0.99 * (1 - k), 0)); son.tono(1900, 0.04, 0.05, 'square', 1500); await esperar(0.12);
  await pasos(9, (k) => eq.moverLlave(0, k)); son.llave(); control.candado = cerrar; control.avisar('candado', cerrar); await esperar(0.3);
  await pasos(6, (k) => eq.moverLlave(0, 1 - k)); await pasos(8, (k) => eq.moverLlave(k, 0)); op.soltar('R'); aviso(cerrar ? 'Candado llaveado.' : 'Candado abierto.', 'bien'); await esperar(0.2); J.vista = 'panel';
}
async function moverPuerta() {
  const abrir = !control.puerta; if (!abrir && control.usb) { aviso(pasoActual()?.pc ? VER_PC : 'Primero desconectá el cable USB.', 'mal'); return; } if (!abrir) { control.usbTapa = false; J.usbListo = false; } if (abrir && control.candado) await moverCandado(false); J.vista = 'panel'; mirarCentro();
  const x = abrir ? GAB.w / 2 - 0.045 : -GAB.w / 2 - 0.18; op.estirar('R', V(Math.max(x, -0.3), GAB.y + 0.43, FRENTE + (abrir ? 0.11 : 0.24)), 'agarre'); await esperar(0.45); son.puerta(); control.puerta = abrir; control.avisar('puerta', abrir); control.avisar('cambio'); await esperar(0.45); op.soltar('R');
}
function pulsar(id) { if (!control.puerta || J.lugar !== 'arriba') return; J.vista = 'panel'; tocar(eq.posBoton(id), () => { eq.bot[id].t = 0.16; son.boton(); control.pulsar(id); }); }
function moverTM(k) { if (!control.puerta || J.lugar !== 'arriba') return; J.vista = 'tm'; tocar(eq.posTM(k).add(V(0, control.tm[k] ? 0.008 : -0.008, 0)), () => { son.llave(); control.moverTM(k); }, 0.34); }
function usarUsb() {
  if (!control.puerta || J.lugar !== 'arriba') return; J.vista = 'panel'; tocar(eq.posUsb(), () => {
    const p = pasoActual(); if (control.usb && p?.pc) return aviso(VER_PC, 'mal'); // un toque de más no saca el cable
    if (p?.conectar || p?.pc) J.usbListo = false;
    son.boton(); if (control.usb) { control.usb = false; eq.nb.visible = false; aviso('Cable USB desconectado.'); } else if (!control.usbTapa) { control.usbTapa = true; aviso('Tapa del puerto USB abierta.'); } else if (J.usbListo) { control.usbTapa = false; J.usbListo = false; aviso('Tapa del puerto USB cerrada.'); }
    else { control.usb = true; J.usbListo = true; eq.nb.visible = true; aviso('Cable USB conectado.', 'bien'); } control.avisar('usb'); control.avisar('cambio');
  }, 0.36);
}
function verNotebook() { J.vista = 'nb'; mirarCentro(); op.primera = true; botonVista(); setTimeout(() => {}, 0); acciones(); }
function usarTelarm(a) {
  const t = control.telarm; son.boton(); t.error = '';
  if (a.startsWith('sel:')) { const n = a.slice(4); if (n !== t.sel) Object.assign(t, { sel: n, con: false, reg: null }); }
  else if (a === 'con') {
    if (t.con) Object.assign(t, { con: false, reg: null });
    else if (!control.usb || !control.activo) { t.error = 'Sin respuesta del equipo.'; aviso(control.usb ? 'El control no responde. ¿Está encendido?' : 'Primero conectá el cable USB.', 'mal'); }
    else if (t.sel !== NUMERO) { t.error = 'El equipo conectado no coincide con el elegido.'; aviso(`Elegí en la lista el equipo de la orden: ${NUMERO}.`, 'mal'); }
    else { t.con = true; aviso('TELARM conectado al ETC.', 'bien'); }
  } else if (a === 'ajuste') aviso('La orden es leer registros. Los ajustes no se tocan.', 'mal');
  else if (!t.con) aviso('Primero tocá “Conectar”.', 'mal');
  else if (['estado', 'eventos', 'fallas'].includes(a.slice(4))) { t.reg = a.slice(4); if (t.reg === 'eventos') esperar(2).then(() => { if (t === control.telarm && t.reg === 'eventos') J.vistas.add('notebook'); }); }
  else aviso('Ese registro no forma parte de la práctica.');
  eq.refrescar(); acciones();
}
function hablarRadio() {
  const p = pasoActual(); if (!p?.radio) { callar(); porRadio(RADIO[0].t, ADELANTE); return; }
  const ult = J.mision.pasos[J.paso + 1] == null, hora = new Date().toLocaleTimeString('es-PY', { hour: '2-digit', minute: '2-digit', hour12: false });
  const listo = (dicho) => { J.vistas.add('radio'); const m = p.dice || `ETC N° ${NUMERO} ${control.cerrado ? 'cerrado' : 'abierto'}.`; callar(); porRadio(dicho || m, respuesta(p, m), ult ? ` Registrado a las ${hora}.` : ''); };
  if (!p.pregunta) return listo(); if (p.pregunta.voz) { callar(); radio(p.pregunta.voz); } modal((t) => { t.append(el('span', p.pregunta.quien || 'Informe por radio', 'quien'), el('h2', p.pregunta.t)); p.pregunta.op.forEach((o, i) => t.append(boton(o, () => { if (i !== p.pregunta.ok(J)) error(p.pregunta.mal); cerrarModal(); listo(o); }))); });
}

function acciones() {
  const c = $('acciones'); c.replaceChildren(); if (!J.enJuego || J.foco) return; const L = J.lugar, p = pasoActual(), P = (t, f, k, guia) => { const b = boton(t, () => { son.iniciar(); f(); }, guia && prefs.ayudas ? 'guia' : ''); if (k) { const q = el('kbd', k.toUpperCase()); b.append(q); b.dataset.k = k; } b.disabled = J.ocupado; c.append(b); };
  const g = (txt) => !!p && new RegExp(txt, 'i').test(J.desvio || p.a);
  if (['suelo', 'numero', 'indicador'].includes(L)) {
    if (L !== 'suelo') P('Volver', volverAlSuelo, 'q'); if (L !== 'numero') P('Ver número', () => hacer(irNumero), '1', g('Ver número')); if (L !== 'indicador') P('Ver indicador', () => hacer(irIndicador), '2', g('debajo del reconectador'));
    P('Usar pértiga', () => hacer(irGancho), '3', g('Usar pértiga')); P('Subir', () => hacer(subir), 'e', g('“Subir”')); P('Radio', hablarRadio, 'r', g('Radio'));
  } else if (L === 'gancho') { P('Ver número', () => hacer(irNumero), '1', g('Ver número')); P('Guardar pértiga', () => hacer(dejarPertiga), 'q', g('Guardar pértiga')); P(control.gancho ? 'Subir gancho' : 'Bajar gancho', () => hacer(() => usarGancho(!control.gancho)), 'e', !!p && (/gancho/i.test(p.t) || g('gancho”')));
    P('Ver indicador', () => hacer(irIndicador), '2', g('debajo del reconectador')); P('Subir', () => hacer(subir), '3', g('“Subir”')); }
  else if (L === 'arriba') {
    P(control.puerta ? 'Cerrar puerta' : 'Abrir puerta', () => hacer(moverPuerta), 'e', g(control.puerta ? 'Cerrar puerta' : 'Abrir puerta'));
    if (control.puerta) { P('Ver panel', () => ver('panel'), '1', J.vista !== 'panel' && !!(p?.luz || p?.usb) && !g('Ver llaves TM')); P('Ver llaves TM', () => ver('tm'), '2', (p?.tm || g('Ver llaves TM')) && J.vista !== 'tm'); if (control.usb) P('Ver computadora', verNotebook, '3', g('Ver computadora')); }
    if (['apagando', 'arrancando'].includes(control.energia)) P('Adelantar la espera', () => control.adelantar(), 'f'); if (!control.puerta && !control.candado) P('Cerrar candado', () => hacer(() => moverCandado(true)), 'c', g('Cerrar candado'));
    P('Bajar', () => { if (control.puerta || !control.candado) { son.error(); aviso(control.puerta ? 'Antes de bajar cerrá la puerta y llaveá el candado.' : 'Antes de bajar llaveá el candado.', 'mal'); return; } hacer(bajar); }, 'q', g('“Bajar”'));
  }
  if (['suelo', 'arriba'].includes(L)) P('Hablar', fraseAzar, 'h'); if (L === 'arriba' && tactil) P('Frases', () => $('frases').classList.toggle('abierta'));
  if (J.libre && !J.ocupado) P('Simular', menuSimular, 'x');
}
function ver(v) { J.vista = v; mirarCentro(); op.primera = true; botonVista(); acciones(); }
function botonVista() { $('btnVista').textContent = (op.primera ? 'Ver desde afuera' : 'Ver con mis ojos') + (tactil ? '' : ' (V)'); }
function cambiarVista() { if (!['suelo', 'arriba'].includes(J.lugar)) return; op.primera = !op.primera; mirarCentro(); if (!op.primera && J.lugar === 'arriba') { C.yaw = 0.75; C.pit = 0.14; C.dist = 2.4; } botonVista(); }

function menuSimular() {
  modal((t) => {
    t.append(el('h2', 'Simular una situación')); const f = (x, fn) => t.append(boton(x, () => { cerrarModal(); fn(); }));
    f('Falla transitoria en la línea', () => control.provocarFalla('transitoria')); f('Falla permanente en la línea', () => control.provocarFalla('permanente')); f('Reparar la línea', () => { control.repararFalla(); aviso('Línea reparada y con tensión.', 'bien'); });
    f('Orden de telemando: ' + (control.cerrado ? 'abrir' : 'cerrar'), () => { if (control.modo !== 'R' || !control.activo || control.congelado) { radio('El ETC no responde al telemando. Está en Local, apagado o congelado.'); return; } if (control.cerrado) control.abrir('telemando'); else control.cerrar('telemando'); radio('Orden enviada por telemando.'); });
    f('Congelar el controlador, se arregla con ON/OFF', () => { control.congelado = 1; aviso('El controlador dejó de responder.'); }); f('Congelar el controlador, solo con llaves TM', () => { control.congelado = 2; aviso('El controlador dejó de responder.'); }); f('Volver', () => {});
  });
}

let firmaT = ''; function marcarTeclas() { // actualiza la lista cuando cambia la situación y resalta la tecla apretada
  const f = [J.lugar, op.primera, J.enJuego, J.foco, prefs.teclas, J.ocupado, $('acciones').children.length, control.puerta, control.gancho, J.vista, control.candado].join(); if (f !== firmaT) { firmaT = f; listaTeclas(); $('frases').hidden = !(J.enJuego && !J.foco && J.lugar === 'arriba' && J.vista !== 'nb'); $('palanca').classList.toggle('v', J.enJuego && J.lugar === 'suelo'); document.body.classList.toggle('en-alto', J.enJuego && J.lugar === 'arriba'); document.body.classList.toggle('en-pc', J.enJuego && J.lugar === 'arriba' && J.vista === 'nb' && op.primera && control.puerta); }
  if (!$('teclas').hidden) for (const q of $('teclas').querySelectorAll('kbd')) q.classList.toggle('ap', !!teclas[q.dataset.t]);
}

const lado = (x, z) => { dir.set(x - cam.position.x, 0, z - cam.position.z).normalize(); const d = V(C.mira.x - cam.position.x, 0, C.mira.z - cam.position.z).normalize(); return dir.x * -d.z + dir.z * d.x; };
function sonidoRuta() { const p = mundo.pasa; son.ruta(p && { ...p, lado: lado(p.x, p.z) }); son.pan = J.foco === 'menu' ? 0 : lado(COMP.x, COMP.z) * 0.45; }
$('frases').lastElementChild.append(...RADIO.map((f) => boton(f.t, () => { son.iniciar(); fraseRadio(f); })));

// ---------- misiones ----------
const pasoActual = () => (J.mision && J.enJuego ? J.mision.pasos[J.paso] : null);
function error(m) { if (J.errores.includes(m)) return; J.errores.push(m); son.error(); aviso(m, 'mal'); }
function reiniciarEscena() {
  callar(); J.orden = null; op.guardarRadio?.(true);
  tareas.length = 0; T.via = []; T.r = null; T.fin = false; J.ocupado = false; J.lugar = 'suelo'; J.perF = null; J.perToca = 0; J.usbListo = false; op.modo = 'suelo'; op.alt = 0; op.primera = false; op.soltar('R'); op.mano.R.w = 0; op.correa.visible = false; op.g.position.set(1.5, 0, 3.4); op.g.rotation.set(0, 0.25, 0); op.vel = 0;
  eq.nb.visible = false; op.equipar({ casco: false, lentes: false, guantes: false, zapaton: false, cinturon: false, radio: false, llave: false }); eq.moverLlave(1, 0); eq.anim.escalera = 0; eq.ponerEscalera(0); verCompanero(false); J.hablo = false; J.fijo = false; eq.senal.visible = false; eq.per.visible = false; J.escMeta = 0; J.seg = new Set(); mirarCentro();
}
function elegir(m) {
  son.iniciar(); $('menu').hidden = true; J.mision = m; J.libre = !m; J.errores = []; J.paso = 0; J.hechos = []; J.vistas = new Set(); J.enJuego = false; J.desvio = null; reiniciarEscena(); control.reiniciar(m ? m.ini() : {}); eq.refrescar(); C.corte = true; J.foco = 'seg:cuerpo';
  if (!m) return seguridad();
  ordenar(m, seguridad);
}
// orden verbal del despachante: el operador la repite antes de ejecutar
function ordenar(m, sigue) {
  let falladas = 0; J.fijo = true; modal((t) => {
    t.append(el('span', 'Centro de Operación de Distribución', 'quien'), el('h2', m.titulo || 'Nueva orden'), el('p', `“${m.orden}”`, 'orden'), el('p', m.pregunta || 'Repetí la orden recibida:'));
    m.repite.forEach((r, i) => { const b = boton(r, () => { if (i === m.bien) { J.fijo = false; J.orden = m; cerrarModal(); callar(); porRadio(r, PROCEDA); sigue?.(); } else { b.className = 'no'; b.disabled = true; son.error(); if (!falladas++) J.errores.push(m.pregunta ? 'La primera respuesta al despachante no fue la correcta.' : 'La orden no se repitió bien la primera vez.'); } }); t.append(b); });
  }); radio(m.orden);
}
function seguridad() {
  $('seg').hidden = false; $('hud').hidden = true; const L = $('segLista'); L.replaceChildren();
  for (const s of SEGURIDAD) { const li = document.createElement('li'), b = document.createElement('button'); b.dataset.id = s.id; b.setAttribute('aria-pressed', 'false'); b.append(document.createElement('i'), el('b', s.t), el('small', s.d)); if (s.opcional) b.querySelector('b').append(el('em', 'Opcional')); b.onclick = () => tildar(s, b); li.append(b); L.append(li); } contar();
}
function contar() { const n = SEGURIDAD.filter((s) => !s.opcional && !J.seg.has(s.id)).length; $('segOk').disabled = n > 0; $('segOk').textContent = n ? `Faltan ${n} punto${n > 1 ? 's' : ''}` : 'Iniciar la maniobra'; }
function tildar(s, b) {
  son.iniciar(); const si = !J.seg.has(s.id); if (si) J.seg.add(s.id); else J.seg.delete(s.id); b.classList.toggle('ok', si); b.setAttribute('aria-pressed', String(si)); if (si) son.tilde(); J.foco = 'seg:' + s.foco;
  if (s.id === 'comunicacion') op.equipar({ radio: si }); else if (['casco', 'lentes', 'guantes', 'zapaton', 'cinturon', 'llave'].includes(s.id)) op.equipar({ [s.id]: si }); else if (s.id === 'companero') verCompanero(si); else if (s.id === 'conos') eq.senal.visible = si; else if (s.id === 'escalera') { J.escMeta = si ? 1 : 0; if (si) son.metal(); } else if (s.id === 'pertiga') eq.per.visible = si; contar();
}
$('segOk').onclick = () => { $('seg').hidden = true; $('hud').hidden = false; J.foco = ''; J.enJuego = true; J.t0 = mundo.reloj.value; J.tPaso = 0; C.yaw = 0.7; C.pit = 0.1; C.dist = 4.8; botonVista(); mostrarPaso(); acciones(); };

const TECLAS = [['W A S D', 'Caminar'], ['Shift', 'Más rápido'], ['Mouse', 'Mirar (arrastrar)'], ['Rueda', 'Acercar o alejar']];
function listaTeclas() { // lista semitransparente en la vista de afuera; las acciones salen de la barra de abajo
  const suelo = J.lugar === 'suelo', ver = prefs.teclas && !tactil && J.enJuego && !J.foco && (suelo || (!op.primera && ['subiendo', 'arriba', 'bajando'].includes(J.lugar))), T = $('teclas'); T.hidden = !ver; if (!ver) return;
  const f = [...(suelo ? TECLAS : TECLAS.slice(2)), ...[...$('acciones').children].filter((b) => b.dataset.k).map((b) => [b.dataset.k.toUpperCase(), b.firstChild.textContent])];
  if (['suelo', 'arriba'].includes(J.lugar)) f.push(['V', op.primera ? 'Ver desde afuera' : 'Ver con mis ojos']); f.push(['Esc', 'Pausa'], ['T', 'Ocultar esta lista']);
  T.lastElementChild.replaceChildren(...f.flatMap(([k, t]) => { const dt = el('dt'); for (const x of k.split(' ')) { const q = el('kbd', x); q.dataset.t = x.toLowerCase(); dt.append(q); } return [dt, el('dd', t)]; }));
}
function mostrarPaso() {
  const p = pasoActual(), o = $('objetivo'); if (J.libre) { o.hidden = false; $('objN').textContent = 'Práctica libre'; $('objT').textContent = `ETC N° ${NUMERO}`; $('objA').textContent = 'Subí, abrí la puerta y tocá los botones. “Simular” provoca fallas y congelamientos.'; return; }
  o.hidden = !p; if (!p) return; $('objN').textContent = `${J.mision.titulo}, paso ${J.paso + 1} de ${J.mision.pasos.length}`; $('objT').textContent = p.t; $('objA').textContent = J.desvio || (prefs.ayudas ? (tactil ? p.a.replace(' (tecla V)', '') : p.a) : '');
}
function revisar(dt) {
  if (!J.enJuego || J.libre || J.foco) return; J.tPaso += dt; const p = pasoActual(); if (!p || J.ocupado && p.radio) return;
  if (!J.ocupado) { const d = comoSeguir(J, p); if (d !== J.desvio) { J.desvio = d; mostrarPaso(); acciones(); } }
  if (p.ok(J)) { son.tilde(); if (p.orden) ordenar(p.orden); J.paso++; J.desvio = null; J.tPaso = 0; J.vistas.clear(); J.hechos = []; if (J.paso >= J.mision.pasos.length) { J.enJuego = false; esperar(3.2).then(terminar); $('objetivo').hidden = true; acciones(); } else { mostrarPaso(); acciones(); } }
}
async function terminar() {
  if (demo.activo) return; const mm = J.mision; await Promise.race([son.cola, new Promise((r) => { setTimeout(r, 14000); })]); if (J.mision !== mm || J.enJuego || demo.activo) return; // deja terminar la conversación
  const m = J.mision, s = Math.round(mundo.reloj.value - J.t0), pts = Math.max(0, 100 - J.errores.length * 15), ant = prefs.puntos[m.id] ?? -1; if (pts > ant) { prefs.puntos[m.id] = pts; guardar(); } son.exito();
  modal((t) => {
    t.append(el('h2', J.errores.length ? 'Misión cumplida, con observaciones' : 'Misión cumplida'), el('div', `${pts} puntos`, 'puntos'), el('p', `Tiempo: ${Math.floor(s / 60)} min ${s % 60} s`)); if (J.errores.length) { const u = el('ul'); J.errores.forEach((e) => u.append(el('li', e))); t.append(u); } t.append(el('p', m.cierre));
    const f = el('div', '', 'fila'), n = MISIONES[MISIONES.indexOf(m) + 1]; if (n) f.append(boton('Siguiente: ' + n.titulo, () => { cerrarModal(); elegir(n); }, 'pri')); f.append(boton('Repetir', () => { cerrarModal(); elegir(m); }), boton('Menú', () => { cerrarModal(); irMenu(); })); t.append(f);
  });
}
function irMenu() {
  demo.detener(); cerrarModal(); J.fijo = false;
  J.enJuego = false; J.mision = null; J.libre = false; $('hud').hidden = true; $('seg').hidden = true; reiniciarEscena(); control.reiniciar(); op.equipar({ llave: true, casco: true, lentes: false, guantes: true, zapaton: true, cinturon: true, radio: true }); verCompanero(true); eq.senal.visible = true; eq.anim.escalera = 1; J.escMeta = 1; eq.ponerEscalera(1); op.g.position.set(1.9, 0, 2.2); op.g.rotation.y = 0.5; J.foco = 'menu'; C.corte = true; $('menu').hidden = false; listar();
}
let verDemo = false; for (const [i, d] of [['pesPrac', false], ['pesDemo', true]]) $(i).onclick = () => { verDemo = d; listar(); };
function listar() {
  $('pesPrac').setAttribute('aria-selected', String(!verDemo)); $('pesDemo').setAttribute('aria-selected', String(verDemo)); $('pesTxt').textContent = verDemo ? 'El operador hace solo toda la maniobra y se explica cada paso con la norma que lo respalda.' : 'Elegí una misión y hacela vos.'; $('btnLibre').hidden = verDemo;
  if (verDemo) { const f = (t, s, d, fn) => { const b = document.createElement('button'); b.append(el('b', t), el('small', s), el('span', d)); b.onclick = fn; return b; }; $('lista').replaceChildren(f('Ver todas seguidas', `Las ${MISIONES.length} maniobras, una detrás de otra`, 'Ver', () => demo.ver(MISIONES[0], true)), ...MISIONES.map((m) => f(m.titulo, m.tema, 'Ver', () => demo.ver(m)))); return; }
  $('lista').replaceChildren(...MISIONES.map((m) => { const b = document.createElement('button'), p = prefs.puntos[m.id]; b.append(el('b', m.titulo), el('small', m.tema), el('span', p == null ? 'Pendiente' : `${p} puntos`)); b.onclick = () => elegir(m); return b; }));
}
$('btnLibre').onclick = () => elegir(null);
$('btnVista').onclick = cambiarVista;
const pausa = () => { if (J.foco || !$('modal').hidden) return; modal((t) => { t.append(el('h2', 'Pausa')); t.append(boton('Seguir', cerrarModal, 'pri'), boton('Opciones', opciones), boton('Controles', controles), boton('Empezar de nuevo', () => { cerrarModal(); $('hud').hidden = true; elegir(J.mision); }), boton('Salir al menú', () => { cerrarModal(); irMenu(); })); }); };
$('btnPausa').onclick = pausa;
function opciones() {
  modal((t) => {
    t.append(el('h2', 'Opciones')); const l = el('label', 'Calidad gráfica'), s = document.createElement('select'); s.id = 'opCal'; for (const [v, n] of [['auto', 'Automática'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']]) { const o = el('option', n); o.value = v; s.append(o); } s.value = prefs.calidad; s.onchange = () => { prefs.calidad = s.value; guardar(); ponerNivel(s.value === 'auto' ? (tactil ? 'movil' : 'alta') : s.value); }; l.append(s); t.append(l);
    for (const [k, n] of [['ayudas', 'Mostrar ayudas'], ['teclas', 'Mostrar lista de teclas']]) { const q = el('label', n), i = document.createElement('input'); i.type = 'checkbox'; i.id = 'op_' + k; i.checked = prefs[k]; i.onchange = () => { prefs[k] = i.checked; guardar(); mostrarPaso(); acciones(); }; q.append(i); t.append(q); }
    t.append(boton('Listo', cerrarModal, 'pri'), el('p', 'Persona 3D: Microsoft Rocketbox (MIT). Motor: three.js (MIT). Voces incluidas: sintéticas, generadas con Supertonic 3. Pasto: opengameart.org (CC BY 3.0), modificado. Los menús de la pantalla son una aproximación.', 'creditos'));
  });
}
function controles() {
  modal((t) => { t.append(el('h2', 'Controles')); const d = el('dl'); for (const [a, b] of tactil ? [['Caminar', 'Palanca de la izquierda'], ['Mirar', 'Arrastrar sobre la imagen'], ['Acercar', 'Juntar o separar dos dedos'], ['Tocar', 'Un toque sobre el botón, la llave o la puerta']] : [['W A S D', 'Caminar. Con Shift, más rápido'], ['Mouse', 'Arrastrar para mirar, rueda para acercar'], ['Clic', 'Tocar un botón, una llave o la puerta'], ['V', 'Cambiar entre tus ojos y la vista de afuera'], ['E, Q, 1, 2, 3, R', 'Acciones de la barra de abajo'], ['T', 'Mostrar u ocultar la lista de teclas'], ['Esc', 'Pausa']]) d.append(el('dt', a), el('dd', b)); t.append(d, boton('Listo', cerrarModal, 'pri')); });
}
$('btnOpc').onclick = opciones; $('btnAyuda').onclick = controles;

const demo = new Demo({ J, control, son, el, boton, modal, elegir, irMenu, cerrarModal, activar, reloj: () => mundo.reloj.value });

// ---------- eventos del equipo ----------
control.escuchar((ev, d) => {
  if (ev === 'reinicio') return; J.hechos.push([ev, d]);
  if (J.enJuego && J.mision) for (const r of J.mision.reglas) if (r.ev === ev && r.si(J, d)) error(r.msg);
  if (ev === 'abrio') { son.maniobra(); } if (ev === 'cerro') son.maniobra(); if (ev === 'disparo') { son.arco(); son.maniobra(); aviso('Actuó la protección: el ETC abrió.', 'mal'); } if (ev === 'cerro' && d === 'recierre') aviso('Recierre automático.'); if (ev === 'lockout') aviso('El ETC quedó abierto y bloqueado (lockout).', 'mal');
  if (ev === 'cabecera') { son.arco(); aviso('El ETC no despejó la falla. Actuó la cabecera del alimentador.', 'mal'); radio('Salió de servicio el alimentador por cabecera.'); }
  if (ev === 'sinrespuesta') aviso('El control no responde.'); if (ev === 'energia') acciones(); if (!control.usb || !control.activo) Object.assign(control.telarm, { con: false, reg: null }); if (['puerta', 'usb', 'gancho', 'candado'].includes(ev)) acciones(); eq?.refrescar();
});

// ---------- entrada ----------
const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), dedos = new Map(); let arr = null, pin = 0;
function bajoCursor(x, y) {
  if (!J.enJuego || J.foco) return null; pt.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(pt, cam); const L = J.lugar;
  const r = ray.intersectObjects(eq.tocables.filter((o) => { const a = o.userData.accion; if (a === 'gancho') return L === 'gancho'; if (L !== 'arriba') return false; if (a === 'puerta') return true; if (a === 'notebook') return eq.nb.visible; return control.puerta; }), false); const a = r[0]?.object.userData.accion;
  if (a === 'notebook' && J.vista === 'nb') { const z = telarm.zona(r[0].uv.x * telarm.AN, (1 - r[0].uv.y) * telarm.AL, tactil ? 14 : 0); return z && 'telarm:' + z; } return a || null;
}
function activar(a) {
  if (!a) return; if (a.startsWith('boton:')) return pulsar(a.slice(6)); if (a.startsWith('tm:')) return moverTM(a.slice(3)); if (a === 'usb') return usarUsb(); if (a === 'puerta') return hacer(moverPuerta); if (a === 'notebook') return J.vista === 'nb' ? undefined : verNotebook(); if (a.startsWith('telarm:')) return usarTelarm(a.slice(7)); if (a === 'gancho') return hacer(() => usarGancho(!control.gancho));
}
function rotar(dx, dy) {
  if (enPrimera()) { const k = 0.0021 * C.fov / 50; if (J.lugar === 'suelo') op.g.rotation.y -= dx * k * 1.6; else C.fpYaw = limitar(C.fpYaw + -dx * k, -1.3, 1.3); C.fpPit = limitar(C.fpPit + -dy * k * -1 * -1, -1.2, 1.3); } else { C.yaw -= dx * 0.006; C.pit = limitar(C.pit + dy * 0.004, -0.55, 1.2); }
}
function acercar(f) { if (enPrimera()) C.zoom = limitar(C.zoom * f, 0.6, 4); else C.dist = limitar(C.dist / f, 0.62, 12); }
lienzo.addEventListener('pointerdown', (e) => { son.iniciar(); dedos.set(e.pointerId, [e.clientX, e.clientY]); arr = { x: e.clientX, y: e.clientY, m: 0 }; try { lienzo.setPointerCapture(e.pointerId); } catch { /* */ } });
lienzo.addEventListener('pointermove', (e) => {
  if (dedos.has(e.pointerId)) { const a = dedos.get(e.pointerId), dx = e.clientX - a[0], dy = e.clientY - a[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pin) acercar(d / pin); pin = d; arr.m = 99; return; } arr.m += Math.abs(dx) + Math.abs(dy); if (arr.m > 6 && !J.foco) rotar(dx, dy); return; }
  const a = bajoCursor(e.clientX, e.clientY), g = $('globo'); lienzo.style.cursor = a ? 'pointer' : 'default'; const info = a?.startsWith('boton:') ? AYUDA_BOTON[a.slice(6)] : a?.startsWith('tm:') ? [{ ca1: 'Entrada CA1', ca2: 'Entrada CA2', bat: 'Batería' }[a.slice(3)], 'Llave termomagnética. Arriba es conectada.'] : a === 'usb' ? ['Puerto USB', control.usb ? 'Tocá para desconectar el cable.' : control.usbTapa ? (J.usbListo ? 'Tocá para cerrar la tapa.' : 'Tocá para conectar el cable.') : 'Tocá para abrir la tapa.'] : null;
  g.classList.toggle('v', !!info && prefs.ayudas); if (info) { g.replaceChildren(el('b', info[0]), document.createTextNode(info[1])); g.style.left = limitar(e.clientX, 135, innerWidth - 135) + 'px'; g.style.top = Math.max(110, e.clientY) + 'px'; }
});
const soltar = (e) => { if (!dedos.delete(e.pointerId)) return; pin = 0; if (e.type === 'pointerup' && arr && arr.m < 9 && !demo.activo) activar(bajoCursor(e.clientX, e.clientY)); if (!dedos.size) arr = null; };
lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar);
lienzo.addEventListener('wheel', (e) => { e.preventDefault(); if (!J.foco) acercar(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase(); if (e.target.matches?.('select,input')) return; if (demo.activo) { if (k === 'escape' || k === ' ') { e.preventDefault(); if (k === ' ') demo.pausar(); else irMenu(); } return; } if (k === 'escape') { if (J.fijo && !$('modal').hidden) return; if (!$('modal').hidden) { if (J.enJuego || J.foco === 'menu') cerrarModal(); } else pausa(); return; } if (!$('modal').hidden || J.foco) return; teclas[k] = true; if (e.repeat) return;
  if (k === 't') { prefs.teclas = !prefs.teclas; guardar(); listaTeclas(); return; }
  if (k === 'v') return cambiarVista(); const b = [...$('acciones').children].find((x) => x.dataset.k === k); if (b && !b.disabled) { e.preventDefault(); b.click(); }
});
addEventListener('keyup', (e) => { teclas[e.key.toLowerCase()] = false; }); addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; });
const pl = $('palanca'), moverPal = (e) => { const r = pl.getBoundingClientRect(); let x = (e.clientX - r.left - 60) / 44, y = (e.clientY - r.top - 60) / 44; const m = Math.max(1, Math.hypot(x, y)); x /= m; y /= m; pal.x = x; pal.y = -y; pl.firstChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
pl.addEventListener('pointerdown', (e) => { pl.setPointerCapture(e.pointerId); moverPal(e); pl.onpointermove = moverPal; }); for (const t of ['pointerup', 'pointercancel']) pl.addEventListener(t, () => { pl.onpointermove = null; pal.x = pal.y = 0; pl.firstChild.style.transform = ''; });

// ---------- pértiga en las manos ----------
const up = V(0, 1, 0);
function pertiga(dt) {
  if (!eq.per.visible) return; const G = eq.per;
  if (J.perF == null) { if (!J.perGuardada) { J.perGuardada = true; eq.extender(0); G.position.set(-0.55, 0.05, 0.42); G.rotation.set(-0.13, 0, 0.10); } if (J.lugar === 'suelo' && op.mano.R.tipo === 'pertiga') { op.soltar('R'); op.soltar('L'); } return; }
  J.perGuardada = false; const p = op.g.position, fw = V(Math.sin(op.g.rotation.y), 0, Math.cos(op.g.rotation.y)), base = V(p.x, 0.72, p.z).addScaledVector(fw, 0.42).add(V(-0.16, 0, 0)), meta = eq.ganPos.clone().add(V(0, eq.ganMovil.position.y + 0.045 * (1 - (J.perToca || 0)) - 0.12, 0));
  eq.extender(limitar(((base.distanceTo(meta) - 0.10) - 1.75) / 4.86, 0, 1) * J.perF); const d = meta.sub(base).normalize(); G.position.copy(base); G.quaternion.setFromUnitVectors(up, d); op.estirar('R', base.clone().addScaledVector(d, 0.75), 'pertiga'); op.estirar('L', base.clone().addScaledVector(d, 0.38), 'pertiga'); void dt;
}

// ---------- bucle ----------
let tLcd = 0;
function paso(dt) {
  for (const t of [...tareas]) { t.t -= dt; if (t.t <= 0) { tareas.splice(tareas.indexOf(t), 1); t.r(dt); } }
  control.avanzar(dt); mover(dt); const m = J.escMeta ?? 1; if (eq.anim.escalera !== m) { eq.anim.escalera = m > eq.anim.escalera ? Math.min(m, eq.anim.escalera + dt * 0.75) : Math.max(m, eq.anim.escalera - dt); eq.ponerEscalera(eq.anim.escalera); }
  eq.avanzar(dt); pertiga(dt); op.avanzar(dt); if (comp.g.visible) companero(dt); revisar(dt); marcarTeclas(); camara(dt); mundo.avanzar(dt, cam.position); sonidoRuta(); ubicarGlobos(); tLcd += dt; if (tLcd > 0.5 && control.puerta) { tLcd = 0; eq.refrescar(); }
}
function dibujar() { if (composer) composer.render(); else renderer.render(scene, cam); }
function ponerNivel(n) { nivel = n; renderer.shadowMap.needsUpdate = true; const s = mundo.sol.shadow; if (s.mapSize.x !== CAL[n].sombra) { s.mapSize.set(CAL[n].sombra, CAL[n].sombra); s.map?.dispose(); s.map = null; } armarPost(); medir(); }

let nCarga = 0; const avance = () => { nCarga++; $('cargaBarra').style.width = Math.min(100, nCarga / 8 * 100) + '%'; };
(async () => {
  try {
    await mundo.cargar(avance); $('cargaTxt').textContent = 'Montando el equipo'; eq = new Equipo(scene, mundo, control); await Promise.all([op.cargar(), comp.cargar()]); comp.equipar({ casco: true, lentes: false, guantes: true, zapaton: true, cinturon: true, radio: true }); comp.mix.update(3.1); comp.mira = 0; comp.foco = V(1, 1.5, 3); avance(); if (document.fonts?.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    control.avisar('cambio'); eq.refrescar(); irMenu(); armarPost(); medir(); paso(0.016); renderer.compile(scene, cam); dibujar();
  } catch (e) { console.error(e); $('cargaTxt').textContent = 'No se pudo cargar el simulador. Recargá la página. Detalle: ' + e.message; return; }
  $('carga').style.opacity = 0; setTimeout(() => $('carga').remove(), PRUEBA ? 0 : 900);
  prepararCelular();
  window.SIM = { listo: true, demo, callar, porRadio, J, C, control, eq, op, comp, mundo, cam, scene, renderer, elegir, irMenu, hacer, activar, MISIONES, paso, dibujar, teclas, ponerNivel, correr(s, dt = 1 / 30) { return (async () => { for (let t = 0; t < s; t += dt) { paso(dt); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); } })(); } };
  if (PRUEBA) return;
  let ant = performance.now(), n = 0, ac = 0;
  renderer.setAnimationLoop((t) => {
    const dt = limitar((t - ant) / 1000, 0, 0.05), real = (t - ant) / 1000; ant = t; if (demo.activo) { if (!demo.pausada) paso(dt); } else if ($('modal').hidden || J.foco) paso(dt); else if (!J.enJuego) paso(dt); dibujar();
    if (prefs.calidad === 'auto' && nivel !== 'baja' && !document.hidden && real < 0.5) { n++; ac += real; if (n === 90) { const f = n / ac; if (f < 32) ponerNivel(nivel === 'alta' ? 'media' : 'baja'); n = 0; ac = 0; } }
  });
})();
