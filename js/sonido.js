// Sonidos generados en el momento: ambiente, clics, maniobras, motores y voz de la radio.
export class Sonido {
  constructor() { this.on = true; this.voz = true; }
  iniciar() {
    if (this.x) { this.x.resume?.(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      const x = this.x = new A(), g = this.g = x.createGain(); g.gain.value = this.on ? 0.8 : 0; g.connect(x.destination);
      const n = x.sampleRate * 3, b = this.ruido = x.createBuffer(1, n, x.sampleRate), d = b.getChannelData(0); let l = 0;
      for (let i = 0; i < n; i++) { l = l * 0.98 + (Math.random() * 2 - 1) * 0.02; d[i] = l * 9 * 0.35 + (Math.random() * 2 - 1) * 0.12; }
      this.viento = this.bucle(420, 0.05); this.motor = this.bucle(240, 0); this.pajaros();
    } catch { this.x = null; }
  }
  bucle(f, v) { const x = this.x, s = x.createBufferSource(), q = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.ruido; s.loop = true; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(this.g); s.start(); return { g, q }; }
  silenciar(on) { this.on = on; if (this.g) this.g.gain.value = on ? 0.8 : 0; if (!on) window.speechSynthesis?.cancel(); }
  tono(f, t, v = 0.1, tipo = 'sine', f2 = f, cu = 0) { const x = this.x; if (!x) return; const o = x.createOscillator(), g = x.createGain(), T = x.currentTime + cu; o.type = tipo; o.frequency.setValueAtTime(f, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), T + t); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(v, T + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, T + t); o.connect(g).connect(this.g); o.start(T); o.stop(T + t + 0.02); }
  golpe(t, v, f, tipo = 'lowpass', cu = 0) { const x = this.x; if (!x) return; const s = x.createBufferSource(), q = x.createBiquadFilter(), g = x.createGain(), T = x.currentTime + cu; s.buffer = this.ruido; q.type = tipo; q.frequency.value = f; g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(0.0001, T + t); s.connect(q).connect(g).connect(this.g); s.start(T, Math.random() * 2); s.stop(T + t + 0.02); }
  pajaros() { const f = () => { if (this.x && this.on && !document.hidden) { const b = 2300 + Math.random() * 1600; for (let i = 0, n = 2 + Math.random() * 4; i < n; i++) this.tono(b, 0.09, 0.012, 'sine', b * (0.8 + Math.random() * 0.5), i * 0.14); } setTimeout(f, 2500 + Math.random() * 6000); }; setTimeout(f, 2000); }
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
  ruta(c) { if (this.motor) { const T = this.x.currentTime; this.motor.g.gain.setTargetAtTime(Math.min(0.9, c * 1.1), T, 0.15); this.motor.q.frequency.setTargetAtTime(170 + c * 900, T, 0.15); } }
  decir(t) {
    if (!this.on || !this.voz || !window.speechSynthesis) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/N°/g, 'número').replace(/41576/g, '4 1 5 7 6').replace(/ETC/g, 'E T C')), v = speechSynthesis.getVoices().filter((q) => q.lang.startsWith('es')); u.voice = v.find((q) => /PY|AR|419|MX|US/.test(q.lang)) || v[0] || null; u.lang = u.voice?.lang || 'es-MX'; if (!v.length) return; u.rate = 1.05; u.pitch = 0.85; speechSynthesis.speak(u); } catch { /* sin voz */ }
  }
}
