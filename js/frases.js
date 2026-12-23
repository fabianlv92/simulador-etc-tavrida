// Todo lo que dicen el operador, el compañero y el Centro de Operación.
// Cada línea tiene su audio en assets/voz/<quien>-<texto>.mp3. Para usar grabaciones propias, reemplazá el .mp3 con el mismo nombre
// y poné VOZ_GRABADA en true: así el audio propio se usa siempre, aunque el navegador tenga una voz paraguaya.
import { MISIONES } from './misiones.js';
import { lineasDemo } from './demo.js';
export const VOZ_GRABADA = false;

const NUM = '41576';
export const AZAR = ['¡Hola!', "¡Mba'éteko!", "¡Mba'éichapa!", '¡Trabajando a full!', '¡Solución!', '¡Copiado!', '¡Hakueterei!'];
// lo que contesta el compañero, cuando corresponde
export const CONTESTA = { '¡Hola!': 'Hola, ¿todo bien?', "¡Mba'éteko!": 'Iporã, ha nde?', "¡Mba'éichapa!": 'Iporãnte.', '¡Hakueterei!': 'Sí, hace mucho calor. Tomá agua.' };
export const COMPANERO_ESCALERA = 'Te sostengo la escalera. Subí.';

export const ADELANTE = 'Adelante, le escucho.', PROCEDA = 'Correcto. Proceda.';
export const ORDEN_LIBRE = [['Abrir', true], ['Cerrar', false]].map(([v, cerrado]) => ({ cerrado, orden: `${v} en forma local el ETC N° ${NUM}.`, repite: [`${v} en forma local el ETC N° ${NUM}.`], bien: 0 }));
// Frases de radio para usar arriba del equipo. "si" compara lo informado con el estado real; "no" es la respuesta cuando no coincide.
export const RADIO = [
  { t: `Centro, operador en el ETC N° ${NUM}.`, r: ADELANTE },
  { t: 'Solicito instrucciones.', pide: true },
  { t: 'Repito la orden recibida.', repite: true, r: PROCEDA },
  { t: 'ETC en modo Local.', si: (c) => c.activo && c.modo === 'L', r: 'Recibido, ETC en Local.', no: 'Acá figura en Remoto. Verifique.' },
  { t: 'ETC abierto.', si: (c) => !c.cerrado, r: 'Recibido, ETC abierto.', no: 'Acá figura cerrado. Verifique y confirme.' },
  { t: 'ETC cerrado.', si: (c) => c.cerrado, r: 'Recibido, ETC cerrado.', no: 'Acá figura abierto. Verifique y confirme.' },
  { t: 'Recierre excluido.', si: (c) => !c.ar, r: 'Recibido, recierre excluido.', no: 'Acá figura incluido. Verifique.' },
  { t: 'Recierre incluido.', si: (c) => c.ar, r: 'Recibido, recierre incluido.', no: 'Acá figura excluido. Verifique.' },
  { t: 'Maniobra local no satisfactoria.', si: (c) => !!c.congelado || !c.activo || c.gancho, r: 'Recibido. Se registra. Aguarde instrucciones.', no: 'El equipo responde. Verifique e intente otra vez.' },
  { t: 'Maniobra terminada, ETC en Remoto.', si: (c) => c.activo && c.modo === 'R', r: 'Recibido. Maniobra registrada.', no: 'Acá figura en Local. Verifique.' },
  { t: 'Copiado. Aguardo nuevas instrucciones.', r: 'Recibido. Quede a la espera.' },
];
export const AVISOS_CENTRO = ['El ETC no responde al telemando. Está en Local, apagado o congelado.', 'Orden enviada por telemando.', 'Salió de servicio el alimentador por cabecera.'];

// respuesta del Centro a un informe
export const respuesta = (p, dice) => p.resp || `Recibido. ${dice}`;
export const archivo = (quien, t) => `${quien}-${t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90)}`;
// cómo se lee en voz alta
export const leible = (t) => t.replace(/N°/g, 'número').replace(/41576/g, 'cuatro, uno, cinco, siete, seis').replace(/41567/g, 'cuatro, uno, cinco, seis, siete').replace(/1205/g, 'uno, dos, cero, cinco').replace(/\bETC\b/g, 'e te cé').replace(/\bSCADA\b/g, 'escada').replace(/LoadBuster/g, 'loud báster').replace(/\bfull\b/g, 'ful').replace(/ON\/OFF/g, 'on of').replace(/\bOff\b/g, 'of').replace(/\bMALF\b/g, 'malf').replace(/\bGRP\b/g, 'ge erre pe').replace(/\bAR\b/g, 'a erre').replace(/\bUSB\b/g, 'u ese be').replace(/bypass/g, 'baipás').replace(/\bMODO\b/g, 'modo').replace(/Bypassear/g, 'Baipasear')
  .replace(/Hakueterei/g, 'Jaku eteréi').replace(/Mba'éteko/g, 'Mba éteko').replace(/Mba'éichapa/g, 'Mba éichapa').replace(/Iporãnte/g, 'Iporánte').replace(/Iporã, ha nde/g, 'Iporá, ja ndé').replace(/[“”]/g, '');

export function lineas() { // lista completa, para generar o revisar los audios
  const L = new Map(), a = (q, t) => t && L.set(archivo(q, t), [q, t]);
  AZAR.forEach((t) => a('operador', t)); Object.values(CONTESTA).forEach((t) => a('companero', t)); a('companero', COMPANERO_ESCALERA);
  [ADELANTE, PROCEDA, ...AVISOS_CENTRO].forEach((t) => a('centro', t)); RADIO.forEach((f) => { a('operador', f.t); a('centro', f.r); a('centro', f.no); });
  const orden = (o) => { a('centro', o.orden); a('operador', o.repite[o.bien]); }; ORDEN_LIBRE.forEach(orden);
  for (const m of MISIONES) { orden(m); for (const p of m.pasos) { if (p.orden) orden(p.orden); if (!p.radio) continue; if (p.pregunta) { p.pregunta.op.forEach((t) => a('operador', t)); a('centro', p.pregunta.voz); } else a('operador', p.dice);
    for (const d of p.dice ? [p.dice] : p.resp ? [''] : [`ETC N° ${NUM} cerrado.`, `ETC N° ${NUM} abierto.`]) a('centro', respuesta(p, d)); } }
  lineasDemo().forEach((t) => a('instructor', t));
  return [...L].map(([f, [q, t]]) => ({ f, q, t, v: leible(t) }));
}
