// Pantalla de la computadora: captura real de TELARM Lite con las partes que cambian dibujadas encima.
// Las medidas están en píxeles de la captura (1365 x 718) más la barra de tareas.
const NUMERO = '41576';
export const AN = 1365, AL = 768;
const FONDO = '#f7f5f1', F = 'Tahoma, Verdana, "DejaVu Sans", sans-serif';
const EQUIPOS = { RC_32416: 180, RC_26503: 234, [NUMERO]: 306, 'Nuevo Reconectador': 360, 'Reconectador ID=111647': 378 };
const REG = { estado: ['Estado del sistema', 293], eventos: ['Eventos', 316], fallas: ['Fallas', 339], perfil: ['Perfil de carga', 362], malf: ['Mal funcionamientos', 385], cambios: ['Cambios', 408], com: ['Registro de comunicación', 431], osc: ['Oscilografías', 454] };
const AJUSTES = { Sistema: 131, Proteccion: 154, 'Comunicación': 177, UDDG: 200 };

// zonas que se pueden tocar: [acción, x, y, ancho, alto]
const ZONAS = [
  ...Object.entries(EQUIPOS).map(([n, y]) => ['sel:' + n, 56, y - 9, 182, 18]), ['con', 381, 405, 93, 28],
  ...Object.entries(REG).map(([k, [, y]]) => ['reg:' + k, 515, y - 11, 380, 22]), ...Object.values(AJUSTES).map((y) => ['ajuste', 515, y - 11, 120, 22]),
];
// zona bajo el punto; con el dedo se acepta la más cercana
export function zona(x, y, margen = 0) {
  let mejor = null, d0 = margen + 0.01;
  for (const [a, zx, zy, w, h] of ZONAS) { const d = Math.hypot(Math.max(zx - x, 0, x - zx - w), Math.max(zy - y, 0, y - zy - h)); if (d < d0) { d0 = d; mejor = a; } }
  return mejor;
}
// parte de la pantalla que conviene mirar de cerca en el celular: [x centro, y centro, ancho]
export const foco = (t) => (t.reg ? [1130, 250, 470] : t.con ? [690, 340, 430] : t.sel === NUMERO ? [364, 340, 260] : [122, 270, 250]);

export function dibujar(g, img, c) {
  const t = c.telarm, txt = (s, x, y, f = '11px', col = '#000', al = 'left') => { g.font = `${f} ${F}`; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); }, caja = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  g.textBaseline = 'middle'; g.drawImage(img, 0, 0); barra(g, txt, caja);
  if (t.sel !== 'RC_32416') {
    caja(76, 171, 162, 18, '#fff'); txt('RC_32416', 78, 180.5); caja(76, EQUIPOS[t.sel] - 9, 162, 18, '#316ac5'); txt(t.sel, 78, EQUIPOS[t.sel] + 0.5, '11px', '#fff');
    caja(272, 56, 176, 24, FONDO); txt(t.sel, 273, 68.5, t.sel.length > 12 ? '700 11px' : '700 14px');
    caja(382, 184, 90, 16, FONDO); txt(/ID=(\d+)/.exec(t.sel)?.[1] || '', 384, 192.5); caja(250, 445, 228, 30, FONDO); // el ID y las series de la captura son del RC_32416
  }
  if (!t.con) { if (t.error) txt(t.error, 497, 560, '11px', '#b01818'); return; }
  caja(386, 409, 84, 20, '#efeade'); g.fillStyle = '#1f9d3a'; g.beginPath(); g.arc(393, 419, 3, 0, 7); g.fill(); txt('Desconectar', 399, 419.5, '700 9.5px', '#000');
  for (const [k, [n, y]] of Object.entries(REG)) { caja(537, y - 8, 200, 16, FONDO); if (t.reg === k) caja(536, y - 8, 130, 16, '#dbe7f7'); txt(n, 539, y + 0.5, '11px', '#0066cc'); caja(539, y + 6, g.measureText(n).width, 1, '#0066cc'); }
  ['Conexión por USB establecida.', `Equipo ${NUMERO}. Lectura de registros terminada.`].forEach((s, i) => txt(s, 497, 560 + i * 17));
  if (!t.reg) return;
  const x = 916, w = 440; caja(x, 91, w, 22, '#ece6d8'); txt(`${REG[t.reg][0]}, ${NUMERO}`, x + 8, 102.5, '700 12px');
  caja(x, 113, w, 582, '#fff'); caja(x, 113, w, 22, '#f3efe4'); g.strokeStyle = '#d3c9b6'; g.strokeRect(x + 0.5, 91.5, w - 1, 603);
  const m = c.mediciones(), si = (v) => (v ? 'ON' : 'OFF'), hora = (h) => h.toLocaleDateString('es-PY') + '  ' + h.toLocaleTimeString('es-PY', { hour12: false });
  const filas = t.reg === 'estado' ? [['Posición', c.gancho ? 'Abierto y bloqueado' : c.cerrado ? 'Cerrado' : 'Abierto'], ['Modo de control', c.modo === 'L' ? 'Local' : 'Remoto'], ['Grupo activo', c.grupo], ['Protección', si(c.prot)], ['Falla a tierra', si(c.ef)], ['Religamento', si(c.ar)], ['Línea viva', si(c.hl)], ['Ia', m.Ia.toFixed(1) + ' A'], ['Ib', m.Ib.toFixed(1) + ' A'], ['Ic', m.Ic.toFixed(1) + ' A'], ['Uab', m.Uab.toFixed(2) + ' kV'], ['Ubc', m.Ubc.toFixed(2) + ' kV'], ['Uca', m.Uca.toFixed(2) + ' kV'], ['Frecuencia', m.f.toFixed(2) + ' Hz']]
    : c[t.reg].slice(0, 22).map((e) => [hora(e.h), e.texto]);
  const [a, b] = t.reg === 'estado' ? ['Señal', 'Valor'] : ['Fecha y hora', 'Descripción']; txt(a, x + 8, 124.5, '700 12px'); txt(b, x + 170, 124.5, '700 12px');
  if (!filas.length) txt('Sin registros', x + 8, 148.5, '13px', '#666');
  filas.forEach(([p, q], i) => { const y = 135 + i * 24; if (i % 2) caja(x + 1, y, w - 2, 24, '#f6f8fc'); txt(p, x + 8, y + 12.5, '13px'); txt(String(q), x + 170, y + 12.5, '13px'); });
}
function barra(g, txt, caja) { // barra de tareas
  const d = new Date(); caja(0, 718, AN, 50, '#e6ebf2'); caja(0, 718, AN, 1, '#cfd6e0'); g.fillStyle = '#0a6fd0'; for (const [x, y] of [[640, 734], [650, 734], [640, 744], [650, 744]]) g.fillRect(x, y, 9, 9);
  caja(676, 730, 26, 26, '#fff'); txt('TEL', 689, 743.5, '700 10px', '#444', 'center'); caja(682, 761, 14, 3, '#0a6fd0');
  txt(d.toLocaleTimeString('es-PY', { hour: '2-digit', minute: '2-digit', hour12: false }), 1350, 735, '11px', '#222', 'right'); txt(d.toLocaleDateString('es-PY'), 1350, 752, '11px', '#222', 'right');
}
