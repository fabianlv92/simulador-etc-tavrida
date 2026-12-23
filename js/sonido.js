// Sonidos generados en el momento (ambiente, clics, maniobras, motores) y voces de assets/voz.
import { VOZ_GRABADA, archivo, leible } from './frases.js';

export class Sonido {
  constructor() { this.turno = 0; this.cola = Promise.resolve(); this.clips = {}; this.pan = 0; }
  // El iPhone en modo silencio calla el audio de las páginas, salvo que se declare como reproducción.
  sinSilencio() {
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch { /* navegador sin esta función */ }
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) return; const n = 8000, v = new DataView(new ArrayBuffer(44 + n)), w = (p, t) => { for (let i = 0; i < t.length; i++) v.setUint8(p + i, t.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    const a = this.mudo = document.createElement('audio'); a.loop = true; a.setAttribute('playsinline', ''); a.src = URL.createObjectURL(new Blob([v], { type: 'audio/wav' })); a.play().catch(() => {});
  }
  seguir() { if (!this.x || this.pausado || document.hidden) return; if (this.x.state !== 'running') this.x.resume?.().catch(() => {}); if (this.mudo?.paused) this.mudo.play().catch(() => {}); }
  iniciar() {
    if (this.x) { this.seguir(); return; } this.sinSilencio();
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      const x = this.x = new A(), g = this.g = x.createGain(); g.gain.value = 0.8; g.connect(x.destination);
      const n = x.sampleRate * 3, b = this.ruido = x.createBuffer(1, n, x.sampleRate), d = b.getChannelData(0); let l = 0;
      for (let i = 0; i < n; i++) { l = l * 0.98 + (Math.random() * 2 - 1) * 0.02; d[i] = l * 9 * 0.35 + (Math.random() * 2 - 1) * 0.12; }
      this.viento = this.bucle(420, 0.05); this.armarRuta(); this.pajaros();
    } catch { this.x = null; }
  }
  bucle(f, v) { const x = this.x, s = x.createBufferSource(), q = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.ruido; s.loop = true; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(this.g); s.start(); return { g, q }; }
  tono(f, t, v = 0.1, tipo = 'sine', f2 = f, cu = 0) { const x = this.x; if (!x) return; const o = x.createOscillator(), g = x.createGain(), T = x.currentTime + cu; o.type = tipo; o.frequency.setValueAtTime(f, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), T + t); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(v, T + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, T + t); o.connect(g).connect(this.g); o.start(T); o.stop(T + t + 0.02); }
  golpe(t, v, f, tipo = 'lowpass', cu = 0) { const x = this.x; if (!x) return; const s = x.createBufferSource(), q = x.createBiquadFilter(), g = x.createGain(), T = x.currentTime + cu; s.buffer = this.ruido; q.type = tipo; q.frequency.value = f; g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(0.0001, T + t); s.connect(q).connect(g).connect(this.g); s.start(T, Math.random() * 2); s.stop(T + t + 0.02); }
  // canto: notas de [frecuencia inicial, final, duración, pausa]
  canto(notas, v, pan) {
    const x = this.x, p = x.createStereoPanner(), q = x.createBiquadFilter(); p.pan.value = pan; q.type = 'lowpass'; q.frequency.value = 5200; q.connect(p).connect(this.g); let T = x.currentTime + 0.05;
    for (const [f, f2, d, e] of notas) {
      const o = x.createOscillator(), o2 = x.createOscillator(), g = x.createGain(), g2 = x.createGain(); o.type = 'sine'; o2.type = 'sine'; g2.gain.value = 0.22;
      for (const [w, k] of [[o, 1], [o2, 2]]) { w.frequency.setValueAtTime(f * k, T); w.frequency.linearRampToValueAtTime(Math.max(f, f2) * 1.06 * k, T + d * 0.4); w.frequency.linearRampToValueAtTime(f2 * k, T + d); w.start(T); w.stop(T + d + 0.05); }
      g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(v, T + d * 0.25); g.gain.linearRampToValueAtTime(v * 0.7, T + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, T + d); o.connect(g); o2.connect(g2).connect(g); g.connect(q); T += d + e;
    }
  }
  pajaros() { // un canto cada uno a dos minutos y medio: pitogüé, hornero, tortolita o un gorjeo suelto
    const az = (a, b) => a + Math.random() * (b - a);
    const f = () => {
      if (this.x && !document.hidden) {
        const v = az(0.045, 0.10), pan = az(-0.9, 0.9), k = az(0.94, 1.06), c = Math.random();
        if (c < 0.35) this.canto([[2700 * k, 3100 * k, 0.11, 0.07], [2500 * k, 2700 * k, 0.10, 0.06], [3300 * k, 2200 * k, 0.34, 0]], v, pan);
        else if (c < 0.6) this.canto(Array.from({ length: 16 }, (_, i) => [(3300 - i * 45) * k, (2900 - i * 45) * k, 0.055, 0.02 + i * 0.004]), v * 0.7, pan);
        else if (c < 0.8) this.canto([[620 * k, 540 * k, 0.24, 0.16], [640 * k, 520 * k, 0.30, 0.2], [620 * k, 520 * k, 0.32, 0]], v * 1.3, pan);
        else this.canto(Array.from({ length: 3 + Math.floor(az(0, 4)) }, () => { const b = az(2600, 4200); return [b, b * az(0.75, 1.3), az(0.05, 0.12), az(0.04, 0.12)]; }), v * 0.8, pan);
      }
      setTimeout(f, az(55000, 160000));
    }; setTimeout(f, 25000);
  }
  boton() { this.golpe(0.03, 0.5, 2600, 'bandpass'); this.tono(1900, 0.03, 0.03, 'square'); }
  tilde() { this.tono(880, 0.09, 0.07); this.tono(1320, 0.14, 0.06, 'sine', 1320, 0.07); }
  llave() { this.golpe(0.05, 0.9, 1500, 'bandpass'); this.tono(210, 0.05, 0.12, 'square', 90); }
  maniobra() { this.golpe(0.22, 1.6, 500); this.tono(120, 0.16, 0.4, 'triangle', 42); this.golpe(0.06, 0.8, 2400, 'bandpass', 0.02); }
  puerta() { this.golpe(0.28, 0.35, 800, 'bandpass'); this.golpe(0.05, 0.8, 1800, 'bandpass', 0.26); }
  metal() { this.tono(640, 0.28, 0.08, 'triangle', 600); this.golpe(0.07, 0.5, 3000, 'bandpass'); }
  paso() { this.golpe(0.09, 0.35, 700); }
  escalon() { this.golpe(0.05, 0.4, 1300, 'bandpass'); this.tono(300, 0.09, 0.05, 'triangle', 260); }
  radio() { this.golpe(0.16, 0.45, 2100, 'bandpass'); this.tono(1150, 0.09, 0.05, 'square'); }
  error() { this.tono(230, 0.2, 0.1, 'sawtooth', 160); }
  exito() { [523, 659, 784, 1047].forEach((f, i) => this.tono(f, 0.32, 0.08, 'triangle', f, i * 0.12)); }
  arco() { this.golpe(0.5, 1.4, 3400, 'bandpass'); this.tono(100, 0.45, 0.35, 'sawtooth', 100); }
  // vehículos: ruido de cubiertas y viento, más el motor, con paneo y efecto Doppler
  armarRuta() {
    const x = this.x, r = this.r = { g: x.createGain(), p: x.createStereoPanner(), q: x.createBiquadFilter(), gm: x.createGain(), o1: x.createOscillator(), o2: x.createOscillator(), qm: x.createBiquadFilter(), s: x.createBufferSource() };
    r.s.buffer = this.ruido; r.s.loop = true; r.q.type = 'lowpass'; r.q.frequency.value = 300; r.g.gain.value = 0; r.gm.gain.value = 0; r.o1.type = r.o2.type = 'sawtooth'; r.qm.type = 'lowpass'; r.qm.frequency.value = 420;
    r.s.connect(r.q).connect(r.g).connect(r.p); r.o1.connect(r.qm); r.o2.connect(r.qm); r.qm.connect(r.gm).connect(r.p); r.p.connect(this.g); r.s.start(); r.o1.start(); r.o2.start();
  }
  ruta(i) { // i: { d: distancia, acerca: velocidad hacia el oyente, lado: -1 a 1, pesado }
    const r = this.r; if (!r) return; const T = this.x.currentTime, a = (p, v, t = 0.08) => p.setTargetAtTime(v, T, t); if (!i) { a(r.g.gain, 0, 0.6); a(r.gm.gain, 0, 0.6); return; }
    const c = 1 / (1 + (i.d / 11) ** 2), l = 1 / (1 + (i.d / 45) ** 2), dop = 1 + 1.5 * i.acerca / 340, f = (i.pesado ? 46 : 78) * dop;
    a(r.g.gain, Math.min(1.7, c * 1.9 + l * 0.24)); a(r.q.frequency, (260 + 2600 * c + 500 * l) * dop); a(r.gm.gain, (c * 0.16 + l * 0.03) * (i.pesado ? 1.7 : 1)); a(r.o1.frequency, f); a(r.o2.frequency, f * 1.507); a(r.qm.frequency, 260 + 900 * c); a(r.p.pan, Math.max(-0.95, Math.min(0.95, i.lado)));
  }

  // ---------- voces ----------
  // Se dicen de a una. "empieza" recibe la duración estimada, para mostrar el globo o el subtítulo.
  decir(quien, t, empieza) { const n = this.turno; this.cola = this.cola.then(() => (n === this.turno ? this.hablar(quien, t, empieza) : null)).catch(() => {}); return this.cola; }
  pausa(s) { const n = this.turno; this.cola = this.cola.then(() => (n === this.turno ? new Promise((r) => { this.fin = r; setTimeout(r, s * 1000); }) : null)); }
  callar() { this.turno++; this.cola = Promise.resolve(); try { this.sonando?.stop(); } catch { /* ya terminó */ } this.fin?.(); window.speechSynthesis?.cancel(); }
  vozPy() { return window.speechSynthesis?.getVoices().find((v) => /^es[-_]PY/i.test(v.lang) && /mario/i.test(v.name)); } // voz masculina paraguaya de Microsoft Edge
  async clip(f) {
    if (!(f in this.clips)) this.clips[f] = fetch(new URL(`../assets/voz/${f}.mp3`, import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => this.x.decodeAudioData(b)).catch(() => null);
    return this.clips[f];
  }
  async hablar(quien, t, empieza) {
    const est = 1.0 + t.length * 0.062, fin = (s) => new Promise((r) => { this.fin = r; setTimeout(r, s * 1000); });
    if (!this.x) { empieza?.(est); return fin(est); }
    const py = quien === 'operador' && !VOZ_GRABADA && this.vozPy(); if (py) { empieza?.(est); return this.sintetizar(t, py, est, fin); }
    const n = this.turno, b = await this.clip(archivo(quien, t)); if (n !== this.turno) return null;
    if (!b) { empieza?.(est); if (quien === 'centro') this.radio(); const v = window.speechSynthesis?.getVoices().filter((q) => q.lang.startsWith('es')) || []; return v.length ? this.sintetizar(t, v.find((q) => /PY|AR|419|MX|US/.test(q.lang)) || v[0], est, fin) : fin(est); }
    const x = this.x, s = this.sonando = x.createBufferSource(), g = x.createGain(); s.buffer = b; empieza?.(b.duration + 0.5);
    if (quien === 'centro') this.porRadio(s, g, b.duration); else { g.gain.value = { companero: 0.95, instructor: 1.0 }[quien] || 1.15; s.connect(g).connect(this.g); }
    s.start(x.currentTime + (quien === 'centro' ? 0.16 : 0)); return fin(b.duration + (quien === 'centro' ? 0.6 : 0.25));
  }
  // El Centro se escucha por la radio del compañero: banda angosta, saturación leve, soplido y corte final
  porRadio(s, g, dur) {
    const x = this.x, T = x.currentTime, hp = x.createBiquadFilter(), lp = x.createBiquadFilter(), md = x.createBiquadFilter(), w = x.createWaveShaper(), p = x.createStereoPanner(), c = new Float32Array(513);
    for (let i = 0; i < 513; i++) { const v = i / 256 - 1; c[i] = Math.tanh(v * 3.2) / Math.tanh(3.2); } w.curve = c; w.oversample = '2x'; hp.type = 'highpass'; hp.frequency.value = 420; lp.type = 'lowpass'; lp.frequency.value = 3100; md.type = 'peaking'; md.frequency.value = 1700; md.gain.value = 5; md.Q.value = 0.8;
    p.pan.value = this.pan; g.gain.value = 0.62; s.connect(hp).connect(w).connect(md).connect(lp).connect(g).connect(p).connect(this.g);
    const r = x.createBufferSource(), rq = x.createBiquadFilter(), rg = x.createGain(), fin = T + 0.16 + dur; r.buffer = this.ruido; r.loop = true; rq.type = 'bandpass'; rq.frequency.value = 1900; rq.Q.value = 0.6;
    rg.gain.setValueAtTime(0.0001, T); rg.gain.linearRampToValueAtTime(0.5, T + 0.02); rg.gain.setTargetAtTime(0.05, T + 0.07, 0.03); rg.gain.setValueAtTime(0.05, fin); rg.gain.linearRampToValueAtTime(0.6, fin + 0.03); rg.gain.setValueAtTime(0.6, fin + 0.15); rg.gain.linearRampToValueAtTime(0.0001, fin + 0.17);
    r.connect(rq).connect(rg).connect(p); r.start(T, Math.random() * 2); r.stop(fin + 0.2); s.onended = () => { try { r.stop(x.currentTime + 0.25); } catch { /* ya paró */ } };
  }
  sintetizar(t, voz, est, fin) {
    return new Promise((r) => { try { const u = new SpeechSynthesisUtterance(leible(t)); u.voice = voz; u.lang = voz.lang; u.rate = 1.05; u.onend = u.onerror = r; this.fin = r; speechSynthesis.speak(u); setTimeout(r, est * 2500); } catch { fin(est).then(r); } });
  }
}
