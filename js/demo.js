// Demostración automática: el operador hace cada misión como corresponde y se explica el porqué de cada paso.
// GUIA: título del paso -> [explicación, documento que lo respalda]. El audio sale de assets/voz/instructor-*.mp3.
import { SEGURIDAD, MISIONES } from './misiones.js';

const ETC = 'Instructivo ETC Tavrida', GEN = 'Procedimiento general, RP 46582', IT = (n, p) => `Instructivo de trabajo N° ${n}, paso ${p}`;
export const TXT = {
  orden: ['El Centro da la orden por radio. El operador la repite completa antes de moverse, para que nadie actúe con una orden mal entendida.', IT(4, '02')],
  lista: ['Antes de intervenir se revisa la seguridad, punto por punto. Si falta uno, no se empieza.', `${GEN}, punto 4.7`],
  listaFin: ['Lista completa. Recién ahora se inicia la maniobra.', `${GEN}, punto 4.1`],
  repite: ['El Centro da una nueva orden. Otra vez se repite antes de ejecutar.', IT(4, '02')],
  fin: ['El Centro confirma que la maniobra terminó. El operador queda a la espera de nuevas instrucciones.', IT(4, '03')],
};
export const GUIA = {
  'Practicá con el Centro': ['Se escucha la orden y se repite igual: la acción, si hay tensión y carga, el componente y su número.', IT(4, '01 y 02')],
  'Elegí la orden que corresponde': ['Un seccionador a cuchilla con tensión y carga se abre con equipo LoadBuster.', IT(4, '01')],
  'Cerrá la comunicación': ['Al terminar se comunica el resultado y se aguardan nuevas instrucciones.', IT(4, '02')],
  'Verificá el número del ETC en el poste': ['Primero se compara el número del poste con el de la orden. Cada equipo tiene un número único.', `${GEN}, punto 4.22`],
  'Mirá el indicador de posición mecánica': ['La posición real se confirma con el indicador que está debajo del equipo: rojo es cerrado, verde es abierto.', ETC],
  'Informá al Centro de Operación': ['Se informa al Centro el resultado de lo que se hizo o se encontró.', IT(1, '07')],
  'Subí la escalera hasta el gabinete': ['Se sube con el compañero sosteniendo la escalera. Arriba, el operador se asegura con la correa y mira el panel de frente.', ETC],
  'Abrí la puerta del gabinete': ['Se abre el candado con la llave y después la puerta, para llegar al controlador.', ''],
  'Pasá el control a modo Local': ['Con el botón MODO se pasa a Local, que es el modo para operar en terreno.', ETC],
  'Abrí el reconectador': ['Con el botón verde se abre el equipo. Tiene que prender la luz Abierto.', ETC],
  'Cerrá el reconectador': ['Con el botón rojo se cierra el equipo. Tiene que prender la luz Cerrado.', ETC],
  'Dejá el control en modo Remoto': ['Al terminar se vuelve a Remoto, para que el Centro recupere el telemando.', ETC],
  'Cerrá la puerta del gabinete': ['Se cierra el gabinete antes de bajar.', ''],
  'Llaveá el candado': ['Se vuelve a llavear el candado antes de bajar, para que nadie ajeno toque el equipo.', ''],
  'Bajá de la escalera': ['Se baja de frente a la escalera, con el compañero sosteniéndola.', ''],
  'Bajá el gancho amarillo con la pértiga': ['Con la pértiga se tira del gancho amarillo hacia abajo. El equipo se abre y queda bloqueado: no cierra por telemando ni desde el controlador.', ETC],
  'Comprobá que no se puede cerrar': ['Se comprueba el bloqueo: se aprieta cerrar y el equipo tiene que seguir abierto.', ETC],
  'Confirmá por radio que la línea está liberada': ['Antes de dar tensión se confirma que se retiraron el personal, las herramientas y la puesta a tierra temporaria.', IT(3, '09')],
  'Subí el gancho amarillo con la pértiga': ['Se sube el gancho con la pértiga. Esto solo habilita el equipo, todavía no lo cierra.', ETC],
  'Seleccioná el grupo 4': ['No se hace bypass: se aprieta GRP hasta el grupo 4. El equipo queda como llave, sin actuar como protección.', ETC],
  'Apretá el botón ON/OFF': ['El controlador está apagado. Se enciende con el botón ON/OFF.', ETC],
  'Esperá a que encienda': ['Se espera a que encienda. En la realidad tarda unos treinta segundos.', ETC],
  'Excluí el recierre': ['Con el botón AR se excluye el recierre. Tiene que prender la luz Off de Religamento.', ETC],
  'Esperá y confirmá que queda cerrado': ['Se espera unos segundos y se confirma que queda cerrado. El cierre de prueba se hace por única vez.', IT(2, '03')],
  'Volvé a incluir el recierre': ['Con el equipo en servicio, el recierre se vuelve a incluir. No hay que olvidarlo.', ETC],
  'Comprobá si responde': ['Se aprieta MODO. Si la luz no cambia, el controlador está congelado y hay que reiniciarlo.', ETC],
  'Apagá con ON/OFF': ['Método uno: se aprieta ON/OFF y se espera a que se apague.', ETC],
  'Aguardá unos segundos': ['Se aguardan unos segundos antes de volver a encender.', ETC],
  'Encendé con ON/OFF': ['Se aprieta ON/OFF y se espera unos treinta segundos, hasta que quede operativo.', ETC],
  'Probá apagar con ON/OFF': ['Primero se prueba el método uno. Si el equipo no reacciona, se pasa al método dos.', ETC],
  'Bajá todas las llaves TM': ['Método dos: se bajan todas las llaves termomagnéticas, abajo a la izquierda.', ETC],
  'Subí todas las llaves TM': ['Después se suben todas otra vez.', ETC],
  'Comprobá si responde el panel': ['Se intenta la maniobra local eléctrica. El panel no responde, así que no se insiste: se informa.', IT(1, '07')],
  'Revisá las llaves TM y el gabinete': ['Se revisan limpieza, insectos, bornes de la batería y conexiones del gabinete.', 'RP 48937, puntos 3.8 y 4.4'],
  'Mirá el registro de fallas': ['La luz MALF está prendida. Se abre el registro de fallas y se lee qué anomalía hay.', 'Manual Tavrida, indicación del panel'],
  'Abrí la tapa del puerto USB': ['Se abre la tapa del puerto USB del panel.', 'Manual Tavrida'],
  'Conectá el cable USB': ['Se conecta la computadora con el cable USB.', 'Manual Tavrida'],
  'Elegí el ETC 41576 en el TELARM': ['En el programa TELARM se elige el equipo de la orden. El número tiene que coincidir con el del poste.', ''],
  'Conectá el TELARM al equipo': ['Con la interfaz USB elegida se aprieta Conectar. El programa lee los registros del equipo.', 'Pantalla de TELARM Lite'],
  'Mirá los eventos en la computadora': ['Se abre el registro de eventos y se lee qué pasó y a qué hora. Leer no cambia la posición del equipo.', 'Manual Tavrida'],
  'Desconectá el cable y cerrá la tapa': ['Se desconecta el cable y se cierra la tapa, para que no entre humedad.', ''],
};
// explicaciones propias de un paso en una misión: "misión:número de paso"
export const PROPIAS = {
  'bloqueo:11': ['El bloqueo no alcanza. Faltan comprobar ausencia de tensión, cortocircuitar y aterrar, y señalizar la zona. Son las cinco reglas de oro.', 'Cinco reglas de oro, Operación segura'],
  'pertiga:7': ['Se informa que la maniobra local no fue satisfactoria. La operación con pértiga la ordena el Centro.', IT(1, '09')],
  'pertiga:10': ['Después de abrir con pértiga, el equipo queda indisponible. El Centro lo señaliza en el SCADA.', IT(1, '10 y 12')],
  'precaucion:4': ['Para trabajar con tensión se excluye el recierre. Si no se puede excluir, el trabajo se suspende.', IT(3, '02, trabajos con tensión')],
  'precaucion:13': ['Trabajo terminado y personal retirado: se restituye la configuración inicial y se vuelve a incluir el recierre.', IT(3, '04, trabajos con tensión')],
  'inspeccion:1': ['Desde abajo se miran la posición, los bornes, los aisladores y los descargadores, buscando golpes, corrosión o conexiones flojas.', 'RP 48937, punto 4.3'],
  'inspeccion:9': ['El operador informa la anomalía y no repara. El Centro carga el reclamo para el área que corresponde.', 'RP 48937, pasos 8.1.10 y 8.1.11'],
};
export const guiaDe = (m, i) => PROPIAS[`${m.id}:${i}`] || GUIA[m.pasos[i].t] || [m.pasos[i].a, ''];
export const textoSeg = (s) => `${s.t}. ${s.d}`;
export function lineasDemo() { return [...Object.values(TXT), ...MISIONES.flatMap((m) => m.pasos.map((_, i) => guiaDe(m, i)))].map((x) => x[0]).concat(SEGURIDAD.filter((s) => !s.opcional).map(textoSeg)); }

const $ = (i) => document.getElementById(i);
export class Demo {
  constructor(api) { Object.assign(this, api, { n: 0, activo: false, pausada: false, rapido: false }); $('demoPausa').onclick = () => this.pausar(); $('demoSaltar').onclick = () => this.saltar(); $('demoSalir').onclick = () => this.irMenu(); }
  detener() { if (!this.activo) return; this.n++; this.activo = false; this.pausar(false); this.soltar?.(); document.body.classList.remove('demo'); $('demo').hidden = true; }
  pausar(p = !this.pausada) { this.pausada = p; $('demoPausa').textContent = p ? 'Seguir' : 'Pausar'; const x = this.son.x; this.son.pausado = p; if (p) x?.suspend(); else x?.resume(); }
  saltar() { if (this.pausada) this.pausar(false); this.salto = true; this.son.callar(); this.soltar?.(); }
  vivo(n) { if (n !== this.n) throw new Error('fin de la demostración'); }
  async dormir(s) { const n = this.n; let t = 0; while (t < s || this.pausada) { await new Promise((r) => setTimeout(r, this.rapido ? 0 : 60)); this.vivo(n); if (this.rapido) return; if (!this.pausada) t += 0.06; } }
  async hasta(f) { const n = this.n; while (!f() || this.pausada) { await new Promise((r) => setTimeout(r, this.rapido ? 0 : 60)); this.vivo(n); } }
  async voces() { // espera a que termine lo que se está diciendo, o a que toquen "Adelantar"
    const n = this.n; if (this.rapido) return this.dormir(0); let q; do { q = this.son.cola; await Promise.race([q, new Promise((r) => { this.soltar = r; })]); this.vivo(n); } while (q !== this.son.cola && !this.salto); this.salto = false; return this.dormir(0.25);
  }
  async explicar([t, ref], titulo) {
    $('demoTit').textContent = titulo; $('demoTxt').textContent = t; $('demoRef').textContent = ref ? `Fuente: ${ref}` : ''; await this.voces(); if (!this.rapido) this.son.decir('instructor', t); return this.voces();
  }
  async tocar(b, espera = 0.9) { if (!b) throw new Error('la demostración no encontró el botón'); b.classList.add('tocando'); b.scrollIntoView?.({ block: 'nearest' }); await this.dormir(espera); b.classList.remove('tocando'); b.click(); }
  accion(t) { return this.hasta(() => !this.J.ocupado && [...$('acciones').children].some((x) => x.textContent.startsWith(t))).then(() => this.tocar([...$('acciones').children].find((x) => x.textContent.startsWith(t)))); }
  opcion(i) { return this.tocar($('modal').querySelectorAll('button')[i], 1.3); }

  async ver(m, seguidas = false) {
    this.detener(); const n = ++this.n; this.activo = true; this.salto = false; document.body.classList.add('demo'); $('demo').hidden = false; $('demoN').textContent = `Demostración automática: ${m.titulo}`;
    try { this.elegir(m); await this.explicar(TXT.orden, 'Recibir la orden'); await this.opcion(m.bien); await this.voces(); await this.revisarSeguridad(seguidas && m !== MISIONES[0]);
      for (let i = 0; i < m.pasos.length; i++) await this.paso(m, i);
      await this.explicar(TXT.fin, 'Fin de la maniobra'); await this.dormir(0.6); this.cerrar(m, seguidas);
    } catch (e) { if (n === this.n) { console.error(e); this.irMenu(); } }
  }
  async revisarSeguridad(breve) {
    await this.explicar(TXT.lista, 'Antes de intervenir');
    for (const s of SEGURIDAD) { if (s.opcional) continue; await this.tocar(document.querySelector(`#segLista [data-id="${s.id}"]`), 0.3); if (breve) await this.dormir(0.5); else await this.explicar([textoSeg(s), ''], s.t); }
    await this.explicar(TXT.listaFin, 'Lista completa'); await this.tocar($('segOk'));
  }
  async paso(m, i) {
    const { J, control: c } = this, p = m.pasos[i], sig = () => J.paso !== i, B = async (b) => { this.activar('boton:' + b); await this.jugar(1); };
    await this.hasta(() => !J.ocupado); $('demoN').textContent = `Demostración automática: ${m.titulo}, paso ${i + 1} de ${m.pasos.length}`;
    if (sig()) return; await this.explicar(guiaDe(m, i), p.t); const t = p.t;
    if (p.radio) { await this.accion('Radio'); if (p.pregunta) { if (p.pregunta.voz) await this.voces(); await this.opcion(p.pregunta.ok(J)); } }
    else if (/número/.test(t)) await this.accion('Ver número'); else if (/indicador/.test(t)) await this.accion('Ver indicador'); else if (/^Subí la escalera/.test(t)) await this.accion('Subir');
    else if (/^Abrí la puerta/.test(t)) await this.accion('Abrir puerta'); else if (/^Cerrá la puerta/.test(t)) await this.accion('Cerrar puerta'); else if (/^Llaveá/.test(t)) await this.accion('Cerrar candado'); else if (/^Bajá de/.test(t)) await this.accion('Bajar');
    else if (/gancho/.test(t)) { await this.accion('Usar pértiga'); await this.accion(/^Bajá/.test(t) ? 'Bajar gancho' : 'Subir gancho'); }
    else if (/gabinete$/.test(t)) await this.accion('Ver llaves TM'); else if (/registro de fallas/.test(t)) await B('malf');
    else if (/llaves TM/.test(t)) { await this.accion('Ver llaves TM'); await this.jugar(0.8); for (const k of ['ca1', 'ca2', 'bat']) { this.activar('tm:' + k); await this.jugar(1); } }
    else if (/ON\/OFF/.test(t)) { if (J.vista !== 'panel') await this.accion('Ver panel'); await B('onoff'); if (!sig() && c.energia === 'arrancando') { await this.jugar(4); await this.accion('Adelantar'); } }
    else if (/^Esperá a que/.test(t)) { await this.jugar(4); if (!sig()) await this.accion('Adelantar'); }
    else if (p.pc) { if (J.vista !== 'nb') await this.accion('Ver computadora'); await this.jugar(1); this.activar('telarm:' + ['sel:41576', 'con', 'reg:eventos'][p.pc - 1]); await this.jugar(p.pc > 2 ? 3 : 1); }
    else if (/USB|cable/.test(t)) { this.activar('usb'); await this.jugar(1.2); if (!sig()) this.activar('usb'); }
    else for (let k = 0; k < 5 && !sig(); k++) { const b = /Local|Remoto|si responde/.test(t) ? 'modo' : /^Abrí el rec/.test(t) ? 'abrir' : /^Cerrá el rec|no se puede cerrar/.test(t) ? 'cerrar' : /grupo 4/.test(t) ? 'grp' : /recierre/.test(t) ? 'ar' : null; if (!b) break; if (J.vista !== 'panel') await this.accion('Ver panel'); await B(b); }
    await this.hasta(sig); await this.voces(); if (p.orden) { await this.explicar(TXT.repite, 'Nueva orden'); await this.opcion(p.orden.bien); await this.voces(); }
  }
  jugar(s) { const f = this.reloj() + s; return this.hasta(() => this.reloj() >= f); } // espera en tiempo de juego
  cerrar(m, seguidas) {
    const sg = MISIONES[MISIONES.indexOf(m) + 1]; this.detener(); const n = this.n;
    this.modal((t) => { const f = this.el('div', '', 'fila'); t.append(this.el('h2', 'Así se hace'), this.el('p', m.cierre)); if (sg) f.append(this.boton(seguidas ? `Sigue: ${sg.titulo}` : `Ver: ${sg.titulo}`, () => { this.cerrarModal(); this.ver(sg, seguidas); }, 'pri')); f.append(this.boton('Practicar esta misión', () => { this.cerrarModal(); this.elegir(m); }), this.boton('Menú', () => { this.cerrarModal(); this.irMenu(); })); t.append(f); });
    if (seguidas && sg) setTimeout(() => { if (n === this.n && !$('modal').hidden && $('modal').querySelector('h2')?.textContent === 'Así se hace') { this.cerrarModal(); this.ver(sg, true); } }, this.rapido ? 0 : 9000);
  }
}
