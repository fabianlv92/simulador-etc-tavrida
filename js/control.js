// Lógica del controlador RC5_4 y del reconectador OSM. No depende del 3D.
// Fuentes: "Instructivo ETC Tavrida" y manual de Tavrida Electric (5.2 Funcionamiento y 6.5 Indicación).

export const ARRANQUE_S = 30; // "tarda 30 segundos aproximadamente"
const APAGADO_S = 4;
const ESPERA_RECIERRE_S = 3;
const RECIERRES = 3;

export class Control {
  constructor() {
    this.oyentes = [];
    this.reiniciar();
  }

  reiniciar(ini = {}) {
    Object.assign(this, {
      energia: 'on', // on | apagando | off | arrancando
      t: 0,
      tm: { ca1: true, ca2: true, bat: true },
      congelado: 0, // 0 no, 1 se recupera con ON/OFF, 2 solo con las llaves TM, 3 no se recupera
      modo: 'R',
      cerrado: true,
      gancho: false, // true: gancho abajo, equipo abierto y bloqueado
      prot: true, ef: true, sef: false, ar: true, hl: false, abr: false,
      grupo: 1,
      malf: false, alarma: false, bloqueo: false, protActiva: false,
      contraste: 0.6,
      puerta: false, candado: true, usbTapa: false, usb: false, // candado: true cuando está llaveado
      telarm: { sel: 'RC_32416', con: false, reg: null, error: '' }, // programa de la computadora
      fuente: true, // tensión del lado fuente
      falla: null, // null | 'transitoria' | 'permanente'
      ciclo: null,
      pantalla: ['inicio'], sel: 0, aviso: null,
      eventos: [], fallas: [],
    }, ini);
    this.anotar('eventos', 'Control en servicio');
    this.avisar('reinicio');
  }

  escuchar(f) { this.oyentes.push(f); }
  avisar(tipo, dato) { for (const f of this.oyentes) f(tipo, dato); }

  anotar(lista, texto) {
    this[lista].unshift({ h: new Date(), texto });
    this[lista].length = Math.min(this[lista].length, 40);
  }

  get activo() { return this.energia === 'on'; }
  get habilitado() { return this.puerta; } // el panel se deshabilita con la puerta cerrada
  get conCarga() { return this.cerrado && this.fuente; }
  get protege() { return this.activo && this.prot && this.grupo !== 4; }
  get alimentado() { return this.tm.ca1 || this.tm.ca2 || this.tm.bat; }

  mostrar(texto, titulo = 'MMI notificación') { this.aviso = { titulo, texto }; this.avisar('lcd'); }

  // ---------- botones del panel ----------
  pulsar(id) {
    this.avisar('boton', id);
    if (!this.habilitado) return;
    if (id === 'onoff') return this.botonOnOff();
    if (!this.activo) return;
    if (this.congelado) { this.avisar('sinrespuesta', id); return; }

    if (this.aviso) {
      if (['enter', 'esc'].includes(id)) { this.aviso = null; this.avisar('lcd'); return; }
      this.aviso = null;
    }
    switch (id) {
      case 'contraste':
        this.contraste = this.contraste >= 0.95 ? 0.25 : this.contraste + 0.175; this.avisar('lcd'); return;
      case 'malf': this.ir('fallas'); this.malf = false; this.avisar('cambio'); return;
      case 'event': this.ir('eventos'); return;
      case 'arriba': case 'abajo': case 'izq': case 'der': case 'enter': case 'esc': return this.navegar(id);
      case 'modo':
        this.modo = this.modo === 'L' ? 'R' : 'L';
        this.anotar('eventos', `Modo ${this.modo === 'L' ? 'Local' : 'Remoto'} por MMI`);
        this.avisar('modo', this.modo); this.avisar('cambio'); return;
      case 'abrir': return this.abrir('MMI'); // el manual indica que Abrir funciona en Local y en Remoto
      case 'cerrar':
        if (this.modo !== 'L') { this.mostrar('Botón pulsador cerrado desactivado en modo Remoto'); this.avisar('rechazo', 'remoto'); return; }
        return this.cerrar('MMI');
    }
    if (this.modo !== 'L') { this.mostrar('Botón desactivado en modo Remoto'); this.avisar('rechazo', 'remoto'); return; }
    switch (id) {
      case 'prot':
        this.prot = !this.prot;
        if (!this.prot) { this.ef = false; this.sef = false; } else this.ef = true;
        this.anotar('eventos', `Protección ${this.prot ? 'ON' : 'OFF'} por MMI`); break;
      case 'ef': case 'sef':
        if (!this.prot) { this.mostrar('Protección en OFF. Activar PROT primero'); return; }
        this[id] = !this[id];
        this.anotar('eventos', `${id === 'ef' ? 'Falla a tierra' : 'Falla sensitiva'} ${this[id] ? 'ON' : 'OFF'} por MMI`); break;
      case 'ar': this.ar = !this.ar; this.anotar('eventos', `Religamento ${this.ar ? 'ON' : 'OFF'} por MMI`); break;
      case 'hl': this.hl = !this.hl; this.anotar('eventos', `Línea viva ${this.hl ? 'ON' : 'OFF'} por MMI`); break;
      case 'abr': this.abr = !this.abr; this.anotar('eventos', `ABR ${this.abr ? 'ON' : 'OFF'} por MMI`); break;
      case 'grp': this.grupo = this.grupo % 4 + 1; this.anotar('eventos', `Grupo ${this.grupo} activo por MMI`); break;
      default: return;
    }
    this.avisar('ajuste', id);
    this.avisar('cambio');
  }

  botonOnOff() {
    if (this.energia === 'on') {
      if (this.congelado >= 2) { this.avisar('sinrespuesta', 'onoff'); return; }
      this.energia = 'apagando'; this.t = 0; this.avisar('energia');
    } else if (this.energia === 'off') {
      if (!this.alimentado) { this.avisar('sinrespuesta', 'onoff'); return; }
      this.energia = 'arrancando'; this.t = 0; this.avisar('energia');
    }
  }

  moverTM(k) {
    this.tm[k] = !this.tm[k];
    this.avisar('tm', k);
    if (!this.alimentado && this.energia !== 'off') {
      this.energia = 'off'; if (this.congelado !== 3) this.congelado = 0; this.ciclo = null; this.avisar('energia');
    }
    this.avisar('cambio');
  }

  // ---------- equipo de potencia ----------
  abrir(origen) {
    if (!this.cerrado) return;
    this.cerrado = false; this.ciclo = null;
    this.anotar('eventos', `Orden de apertura por ${origen}`);
    this.anotar('eventos', `Abierto por ${origen}`);
    this.avisar('abrio', origen); this.avisar('cambio');
  }

  cerrar(origen) {
    if (this.cerrado) return;
    this.anotar('eventos', `Orden de cierre por ${origen}`);
    if (this.gancho) {
      this.anotar('fallas', 'Tiempo de cierre excesivo');
      this.malf = true; this.mostrar('Tiempo de cierre excesivo', 'Registro de fallas');
      this.avisar('rechazo', 'gancho'); this.avisar('cambio'); return;
    }
    this.cerrado = true; this.bloqueo = false; this.protActiva = false;
    if (origen !== 'recierre') this.ciclo = null;
    this.anotar('eventos', `Cerrado por ${origen}`);
    this.avisar('cerro', origen); this.avisar('cambio');
    if (this.falla) this.t0falla = 0.35;
  }

  moverGancho(abajo) {
    if (this.gancho === abajo) return;
    this.gancho = abajo; this.ciclo = null;
    if (abajo) {
      const estaba = this.cerrado;
      this.cerrado = false; this.alarma = true;
      this.anotar('fallas', 'Bobina del OSM aislada');
      this.anotar('eventos', 'Apertura mecánica');
      if (estaba) this.avisar('abrio', 'gancho');
    } else {
      this.alarma = false;
      this.anotar('eventos', 'Gancho en posición de funcionamiento');
    }
    this.avisar('gancho', abajo); this.avisar('cambio');
  }

  // ---------- fallas en la red ----------
  provocarFalla(tipo) {
    this.falla = tipo; this.t0falla = 0.4;
    this.avisar('falla', tipo);
  }
  repararFalla() { this.falla = null; this.fuente = true; this.avisar('cambio'); }

  disparo() {
    this.protActiva = true;
    this.cerrado = false;
    this.anotar('fallas', 'Disparo por sobrecorriente OC1+');
    this.anotar('eventos', 'Abierto por protección');
    this.avisar('disparo');
    const c = this.ciclo || { n: 0 };
    const recierra = this.ar && !this.hl && !this.gancho && c.n < RECIERRES;
    if (recierra) this.ciclo = { n: c.n + 1, t: ESPERA_RECIERRE_S };
    else { this.ciclo = null; this.bloqueo = true; this.anotar('eventos', 'Bloqueo (lockout)'); this.avisar('lockout'); }
    this.avisar('cambio');
  }

  // ---------- paso del tiempo ----------
  avanzar(dt) {
    if (this.energia === 'apagando') {
      this.t += dt;
      if (this.t >= APAGADO_S) { this.energia = 'off'; this.congelado = 0; this.avisar('energia'); this.avisar('cambio'); }
    } else if (this.energia === 'arrancando') {
      this.t += dt;
      if (this.t >= ARRANQUE_S) {
        this.energia = 'on'; this.modo = 'L'; this.pantalla = ['inicio']; this.sel = 0; this.aviso = null;
        this.anotar('eventos', 'Encendido'); this.avisar('energia'); this.avisar('cambio');
      }
    }
    if (this.falla && this.cerrado && this.fuente && this.t0falla != null) {
      this.t0falla -= dt;
      if (this.t0falla <= 0) {
        this.t0falla = null;
        if (this.protege) this.disparo();
        else { this.fuente = false; this.avisar('cabecera'); this.avisar('cambio'); }
      }
    }
    if (this.ciclo && !this.cerrado && this.activo) {
      this.ciclo.t -= dt;
      if (this.ciclo.t <= 0) {
        if (this.falla === 'transitoria') this.falla = null;
        const c = this.ciclo; this.cerrar('recierre'); this.ciclo = this.falla ? c : null;
      }
    }
  }
  adelantar() { this.t = 1e9; }

  // ---------- pantalla ----------
  ir(p) { this.pantalla = ['inicio', p]; this.sel = 0; this.avisar('lcd'); }
  navegar(id) {
    const m = this.menu();
    if (id === 'arriba') this.sel = Math.max(0, this.sel - 1);
    if (id === 'abajo') this.sel = Math.min(m.filas.length - 1, this.sel + 1);
    if (id === 'esc' || id === 'izq') { if (this.pantalla.length > 1) this.pantalla.pop(); this.sel = 0; }
    if (id === 'enter' || id === 'der') {
      const d = this.pantalla.at(-1) === 'inicio' ? 'principal' : m.destinos?.[this.sel];
      if (d) { this.pantalla.push(d); this.sel = 0; }
    }
    this.avisar('lcd');
  }

  mediciones() {
    const i = this.conCarga ? 1 : 0, u = this.fuente ? 1 : 0, r = Math.sin(performance.now() / 2600);
    return {
      Ia: i * (84 + r * 2), Ib: i * (81 - r * 1.5), Ic: i * (86 + r), In: i * (4 + r * 0.6),
      Uab: u * (22.9 + r * 0.04), Ubc: u * (23.0 - r * 0.03), Uca: u * (22.9 + r * 0.02), f: u * 50,
    };
  }

  menu() {
    const oo = (v) => (v ? 'ON' : 'OFF'), hhmm = (d) => d.toLocaleTimeString('es-PY', { hour12: false });
    const M = this.mediciones();
    switch (this.pantalla.at(-1)) {
      case 'principal': return {
        titulo: 'Menú principal', filas: ['Datos de indicación', 'Datos de control', 'Ajustes'],
        destinos: ['indicacion', 'control', 'ajustes'] };
      case 'indicacion': return { titulo: 'Datos de indicación', filas: [
        `Ia ${M.Ia.toFixed(0)} A|Uab ${M.Uab.toFixed(1)} kV`, `Ib ${M.Ib.toFixed(0)} A|Ubc ${M.Ubc.toFixed(1)} kV`,
        `Ic ${M.Ic.toFixed(0)} A|Uca ${M.Uca.toFixed(1)} kV`, `In ${M.In.toFixed(0)} A|F ${M.f.toFixed(1)} Hz`,
        `Entrada CA1|${oo(this.tm.ca1)}`, `Entrada CA2|${oo(this.tm.ca2)}`, `Batería|${oo(this.tm.bat)}`, 'Registro de eventos', 'Registro de fallas'],
        destinos: { 7: 'eventos', 8: 'fallas' } };
      case 'control': return { titulo: 'Datos de control', filas: [
        `Modo de control|${this.modo === 'L' ? 'Local' : 'Remoto'}`, `Protección|${oo(this.prot)}`, `Falla a tierra|${oo(this.ef)}`,
        `Falla sensitiva|${oo(this.sef)}`, `Religamento|${oo(this.ar)}`, `Línea viva|${oo(this.hl)}`, `ABR|${oo(this.abr)}`, `Grupo activo|${this.grupo}`] };
      case 'ajustes': return { titulo: 'Ajustes', filas: [`Grupo activo|${this.grupo}`, this.grupo === 4 ? 'Sin protecciones|Llave' : 'Con protecciones|Recon.', 'Edición|TELARM'] };
      case 'eventos': case 'fallas': {
        const L = this[this.pantalla.at(-1)];
        return { titulo: this.pantalla.at(-1) === 'eventos' ? 'Registro de eventos' : 'Registro de fallas', filas: L.length ? L.map((e) => `${hhmm(e.h)} ${e.texto}`) : ['Sin registros'] };
      }
      default: return { titulo: this.bloqueo ? 'Bloqueo' : 'Estado', filas: [
        `Posición|${this.gancho ? 'Abierto, bloq.' : this.cerrado ? 'Cerrado' : 'Abierto'}`, `Modo de control|${this.modo === 'L' ? 'Local' : 'Remoto'}`,
        `Corriente Ia|${M.Ia.toFixed(0)} A`, `Grupo activo|${this.grupo}`] };
    }
  }

  // ---------- luces ----------
  luces() {
    const on = this.activo && this.habilitado, prueba = this.energia === 'arrancando' && this.t > 22 && this.t < 24;
    const l = {};
    const p = (k, v) => { l[k] = prueba || (on && !!v); };
    p('malf', this.malf); p('alarma', this.alarma); p('bloqueo', this.bloqueo); p('protact', this.protActiva);
    p('local', this.modo === 'L'); p('remoto', this.modo === 'R'); p('cerrado', this.cerrado); p('abierto', !this.cerrado);
    for (const k of ['prot', 'ef', 'sef', 'ar', 'hl', 'abr']) { p(k + '1', this[k]); p(k + '0', !this[k]); }
    for (let g = 1; g <= 4; g++) p('g' + g, this.grupo === g);
    return l;
  }
}
