// Lista de seguridad y misiones. Todo el texto se puede editar acá sin tocar el resto.
export const SEGURIDAD = [
  { id: 'comunicacion', t: 'Radio y comunicación', d: 'Radio encendida y con batería. Orden recibida y repetida al Centro de Operación.', foco: 'cuerpo' },
  { id: 'ropa', t: 'Uniforme de trabajo', d: 'Camisa de manga larga prendida, pantalón largo, sin anillos, reloj ni cadenas.', foco: 'cuerpo' },
  { id: 'casco', t: 'Casco con barbijo', d: 'Sin fisuras, bien ajustado y con el barbijo prendido.', foco: 'cabeza' },
  { id: 'guantes', t: 'Guantes', d: 'Secos, sin cortes ni pinchaduras.', foco: 'manos' },
  { id: 'zapaton', t: 'Zapatón contra riesgo eléctrico', d: 'Suela entera, seca y bien atado.', foco: 'pies' },
  { id: 'cinturon', t: 'Cinturón de seguridad y correa', d: 'Costuras, hebillas y mosquetones en buen estado.', foco: 'cuerpo' },
  { id: 'movil', t: 'Móvil estacionado con balizas', d: 'Fuera de la calzada, con freno de mano y luces titilando.', foco: 'movil' },
  { id: 'conos', t: 'Zona señalizada con conos', d: 'Un cono detrás y otro delante del móvil. Cinta alrededor del poste.', foco: 'zona' },
  { id: 'escalera', t: 'Escalera apoyada y atada', d: 'Peldaños sanos, pies firmes en el suelo y tope atado al poste.', foco: 'escalera' },
  { id: 'pertiga', t: 'Pértiga', d: 'Limpia, seca y sin rajaduras. Tramos trabados.', foco: 'pertiga' },
  // opcional: se puede iniciar la maniobra sin tildarlo
  { id: 'lentes', t: 'Lentes de seguridad', d: 'Según la tarea: polvo, viento o riesgo de proyección de partículas.', foco: 'cabeza', opcional: true },
];

const NUM = '41576';
const S = {
  numero: { t: `Verificá el número del ETC en el poste`, a: 'Tocá “Ver número”. Tiene que coincidir con el de la orden.', ok: (s) => s.visto('numero') },
  subir: { t: 'Subí la escalera hasta el gabinete', a: 'Tocá “Subir”. El panel se mira de frente: desde abajo las luces parecen apagadas.', ok: (s) => s.lugar === 'arriba' },
  puerta: { t: 'Abrí la puerta del gabinete', a: 'Tocá la puerta o el botón “Abrir puerta”.', ok: (s) => s.c.puerta },
  local: { t: 'Pasá el control a modo Local', a: 'Mirá con tus ojos (tecla V) y apretá MODO hasta que prenda la luz Local.', ok: (s) => s.c.activo && s.c.modo === 'L' && !s.c.congelado, luz: 'modo' },
  remoto: { t: 'Dejá el control en modo Remoto', a: 'Apretá MODO. Así el Centro de Operación vuelve a tener telemando.', ok: (s) => s.c.activo && s.c.modo === 'R', luz: 'modo' },
  cerrarp: { t: 'Cerrá la puerta del gabinete', a: 'Tocá “Cerrar puerta”.', ok: (s) => !s.c.puerta },
  bajar: { t: 'Bajá de la escalera', a: 'Tocá “Bajar”.', ok: (s) => ['suelo', 'indicador', 'numero', 'gancho'].includes(s.lugar) },
  indicador: (p) => ({ t: 'Mirá el indicador de posición mecánica', a: `Está debajo del reconectador: rojo es CERRADO, verde es ABIERTO.${p ? ` Tiene que verse ${p}.` : ''}`, ok: (s) => s.visto('indicador') }),
  informar: (msg) => ({ t: 'Informá al Centro de Operación', a: 'Tocá “Radio”.', radio: true, dice: msg, ok: (s) => s.visto('radio') }),
};
const fin = [S.remoto, S.cerrarp, S.bajar];
const noAbrir = { ev: 'abrio', si: () => true, msg: 'Abriste el equipo sin que la orden lo pida. Dejaste usuarios sin servicio.' };

export const MISIONES = [
  {
    id: 'posicion', titulo: 'Leer la posición real', tema: 'Indicador de posición mecánica', ini: () => ({ cerrado: Math.random() < 0.5 }),
    orden: `Verificar en terreno la posición del ETC N° ${NUM}.`, repite: ['Verificar la posición del ETC N° 41576.', 'Verificar la posición del ETC N° 41567.', 'Abrir en forma local el ETC N° 41576.'],
    pasos: [S.numero, S.indicador(), { ...S.informar(), pregunta: { t: '¿En qué posición está el equipo?', op: ['Cerrado', 'Abierto'], ok: (s) => (s.c.cerrado ? 0 : 1), mal: 'La posición informada no coincide con el indicador mecánico.' } }],
    reglas: [], cierre: 'La luz del panel no alcanza: la posición real se confirma con el indicador que está debajo del equipo.',
  },
  {
    id: 'local', titulo: 'Abrir y cerrar en forma local', tema: 'Manipulación básica del controlador', ini: () => ({}),
    orden: `Abrir en forma local el ETC N° ${NUM}.`, repite: ['Cerrar en forma local el ETC N° 41576.', 'Abrir en forma local el ETC N° 41576.', 'Abrir con pértiga el ETC N° 41576.'], bien: 1,
    pasos: [S.numero, S.subir, S.puerta, S.local,
      { t: 'Abrí el reconectador', a: 'Apretá el botón verde O. Tiene que prender la luz Abierto.', ok: (s) => !s.c.cerrado, luz: 'abrir', luego: `Recibido, ETC abierto. Ahora cerrar en forma local el ETC N° ${NUM}.` },
      { t: 'Cerrá el reconectador', a: 'Apretá el botón rojo I. Tiene que prender la luz Cerrado.', ok: (s) => s.c.cerrado, luz: 'cerrar' },
      ...fin, S.indicador('CERRADO'), S.informar('ETC cerrado, en Remoto y con el indicador en rojo.')],
    reglas: [{ ev: 'rechazo', si: (s, d) => d === 'remoto', msg: 'Con el control en Remoto el panel no cierra. Primero pasá a Local.' }],
    cierre: 'Local es para operar en terreno. Al terminar siempre se devuelve a Remoto.',
  },
  {
    id: 'bloqueo', titulo: 'Bloquear con pértiga', tema: 'Apertura y bloqueo de forma local', ini: () => ({}),
    orden: `Trabajo programado aguas abajo. Abrir y bloquear con pértiga el ETC N° ${NUM}.`, repite: ['Abrir y bloquear con pértiga el ETC N° 41576.', 'Abrir desde el controlador el ETC N° 41576.', 'Abrir y bloquear con pértiga el ETC N° 41756.'],
    pasos: [S.numero, { t: 'Bajá el gancho amarillo con la pértiga', a: 'Tocá “Usar pértiga” y después “Bajar gancho”.', ok: (s) => s.c.gancho }, S.indicador('ABIERTO'), S.subir, S.puerta, S.local,
      { t: 'Comprobá que no se puede cerrar', a: 'Apretá el botón rojo I. Con el gancho abajo el equipo tiene que quedar abierto.', ok: (s) => s.hubo('rechazo', 'gancho'), luz: 'cerrar' },
      ...fin, S.informar('ETC abierto y bloqueado con el gancho abajo. No cierra desde el controlador.')],
    reglas: [{ ev: 'gancho', si: (s, d) => d === false, msg: 'Sacaste el bloqueo con el trabajo en curso.' }],
    cierre: 'Con el gancho abajo no cierra ni el telemando ni el controlador. Antes de trabajar faltan la prueba de ausencia de tensión y la puesta a tierra.',
  },
  {
    id: 'desbloqueo', titulo: 'Sacar el bloqueo y cerrar', tema: 'Apertura y bloqueo de forma local', ini: () => ({ cerrado: false, gancho: true, alarma: true }),
    orden: `Trabajo terminado y personal retirado. Retirar el bloqueo y cerrar en forma local el ETC N° ${NUM}.`, repite: ['Retirar el bloqueo del ETC N° 41576 y dejarlo abierto.', 'Mantener bloqueado el ETC N° 41576.', 'Retirar el bloqueo y cerrar en forma local el ETC N° 41576.'], bien: 2,
    pasos: [S.numero, { t: 'Subí el gancho amarillo con la pértiga', a: 'Tocá “Usar pértiga” y después “Subir gancho”.', ok: (s) => !s.c.gancho }, S.subir, S.puerta, S.local, { t: 'Cerrá el reconectador', a: 'Apretá el botón rojo I.', ok: (s) => s.c.cerrado, luz: 'cerrar' }, ...fin, S.indicador('CERRADO'), S.informar('Bloqueo retirado. ETC cerrado y en Remoto.')],
    reglas: [{ ev: 'rechazo', si: (s, d) => d === 'gancho', msg: 'Intentaste cerrar con el gancho todavía abajo.' }],
    cierre: 'Subir el gancho no cierra el equipo: solo lo habilita. El cierre se da desde el panel o por telemando.',
  },
  {
    id: 'grupo4', titulo: 'Cambiar al grupo 4', tema: 'Cambio de grupo de forma local', ini: () => ({}),
    orden: `El ETC N° ${NUM} tiene actuaciones excesivas. ¿Qué proponés?`, repite: ['Bypassear el equipo.', 'No bypassear: pasar el equipo al grupo 4.', 'Abrir el equipo y dejarlo bloqueado.'], bien: 1, pregunta: 'Respondé al despachante',
    pasos: [S.numero, S.subir, S.puerta, S.local, { t: 'Seleccioná el grupo 4', a: 'Apretá GRP hasta que prenda la luz 4.', ok: (s) => s.c.grupo === 4, luz: 'grp' }, ...fin, S.informar('ETC en grupo 4. Queda como llave, sin protecciones.')],
    reglas: [noAbrir], cierre: 'En el grupo 4 el equipo queda como llave y no actúa como protección. No hace falta bypassear.',
  },
  {
    id: 'encendido', titulo: 'Encender el controlador', tema: 'Controlador apagado', ini: () => ({ energia: 'off' }),
    orden: `Sin comunicación con el ETC N° ${NUM}. Verificar y encender el controlador.`, repite: ['Apagar el controlador del ETC N° 41576.', 'Abrir en forma local el ETC N° 41576.', 'Verificar y encender el controlador del ETC N° 41576.'], bien: 2,
    pasos: [S.numero, S.subir, S.puerta, { t: 'Apretá el botón ON/OFF', a: 'Está a la izquierda, debajo de la pantalla.', ok: (s) => s.c.energia !== 'off', luz: 'onoff' }, { t: 'Esperá a que encienda', a: 'Tarda unos 30 segundos.', ok: (s) => s.c.activo }, ...fin, S.indicador('CERRADO'), S.informar('Controlador encendido, en Remoto. ETC cerrado.')],
    reglas: [noAbrir], cierre: 'Luces normales: Protección ON, Falla a tierra ON, Falla sensitiva OFF, Religamento ON, Línea viva OFF y el grupo activo.',
  },
  {
    id: 'recierre', titulo: 'Probar el cierre tras una actuación', tema: 'Exclusión de recierre', ini: () => ({ cerrado: false, bloqueo: true, protActiva: true }),
    orden: `El ETC N° ${NUM} actuó y quedó abierto. Línea recorrida sin novedad. Probar el cierre con el recierre excluido.`, repite: ['Cerrar el ETC N° 41576 con el recierre incluido.', 'Probar el cierre del ETC N° 41576 con el recierre excluido.', 'Pasar al grupo 4 el ETC N° 41576.'], bien: 1,
    pasos: [S.numero, S.subir, S.puerta, S.local, { t: 'Excluí el recierre', a: 'Apretá AR hasta que prenda Off en Religamento.', ok: (s) => !s.c.ar, luz: 'ar' }, { t: 'Cerrá el reconectador', a: 'Apretá el botón rojo I.', ok: (s) => s.c.cerrado, luz: 'cerrar' }, { t: 'Esperá y confirmá que queda cerrado', a: 'Mirá la luz Cerrado unos segundos.', ok: (s) => s.c.cerrado && s.tPaso > 4 }, { t: 'Volvé a incluir el recierre', a: 'Apretá AR hasta que prenda On.', ok: (s) => s.c.ar, luz: 'ar' }, ...fin, S.indicador('CERRADO'), S.informar('Cierre satisfactorio. Recierre incluido y ETC en Remoto.')],
    reglas: [{ ev: 'cerro', si: (s) => s.c.ar, msg: 'Cerraste con el recierre incluido. Si la falla sigue, el equipo recierra sobre ella varias veces.' }],
    cierre: 'Excluir el recierre para probar y volver a incluirlo cuando el equipo queda en servicio.',
  },
  {
    id: 'metodo1', titulo: 'Control congelado, método 1', tema: 'Reinicio con el botón ON/OFF', ini: () => ({ congelado: 1 }),
    orden: `El ETC N° ${NUM} no responde al telemando. Verificar y reiniciar el controlador.`, repite: ['Verificar y reiniciar el controlador del ETC N° 41576.', 'Abrir con pértiga el ETC N° 41576.', 'Reiniciar el controlador del ETC N° 41567.'],
    pasos: [S.numero, S.subir, S.puerta, { t: 'Comprobá si responde', a: 'Apretá MODO y mirá si cambia la luz.', ok: (s) => s.hubo('sinrespuesta'), luz: 'modo' }, { t: 'Apagá con ON/OFF', a: 'Apretá ON/OFF y esperá a que se apague.', ok: (s) => s.c.energia === 'off', luz: 'onoff' }, { t: 'Aguardá unos segundos', a: 'No vuelvas a apretar todavía.', ok: (s) => s.tPaso > 4 }, { t: 'Encendé con ON/OFF', a: 'Apretá ON/OFF y esperá unos 30 segundos.', ok: (s) => s.c.activo, luz: 'onoff' }, S.local, ...fin, S.indicador('CERRADO'), S.informar('Controlador reiniciado y operativo. ETC cerrado y en Remoto.')],
    reglas: [noAbrir], cierre: 'Después de un congelamiento la posición se confirma siempre con el indicador mecánico.',
  },
  {
    id: 'metodo2', titulo: 'Control congelado, método 2', tema: 'Reinicio con las llaves TM', ini: () => ({ congelado: 2 }),
    orden: `El ETC N° ${NUM} no responde al telemando. Verificar y reiniciar el controlador.`, repite: ['Pasar al grupo 4 el ETC N° 41576.', 'Verificar y reiniciar el controlador del ETC N° 41576.', 'Cerrar en forma local el ETC N° 41576.'], bien: 1,
    pasos: [S.numero, S.subir, S.puerta, { t: 'Probá apagar con ON/OFF', a: 'Es el método 1. Mirá si reacciona.', ok: (s) => s.hubo('sinrespuesta', 'onoff'), luz: 'onoff' }, { t: 'Bajá todas las llaves TM', a: 'Están abajo a la izquierda: CA1, CA2 y Batería.', ok: (s) => !s.c.alimentado, tm: true }, { t: 'Subí todas las llaves TM', a: 'Las tres tienen que quedar arriba.', ok: (s) => s.c.tm.ca1 && s.c.tm.ca2 && s.c.tm.bat, tm: true }, { t: 'Encendé con ON/OFF', a: 'Apretá ON/OFF y esperá unos 30 segundos.', ok: (s) => s.c.activo, luz: 'onoff' }, S.local, ...fin, S.indicador('CERRADO'), S.informar('Controlador reiniciado con las llaves TM. ETC cerrado y en Remoto.')],
    reglas: [noAbrir], cierre: 'Si queda una sola fuente arriba, el control sigue alimentado y no se reinicia. Hay que bajar las tres.',
  },
  {
    id: 'usb', titulo: 'Conectar la computadora', tema: 'Puerto USB del panel', ini: () => ({}),
    orden: `Conectar la computadora al ETC N° ${NUM} y verificar el registro de eventos.`, repite: ['Conectar la computadora y cambiar el ajuste del ETC N° 41576.', 'Abrir en forma local el ETC N° 41576.', 'Conectar la computadora al ETC N° 41576 y verificar los eventos.'], bien: 2,
    pasos: [S.numero, S.subir, S.puerta, { t: 'Abrí la tapa del puerto USB', a: 'Está abajo a la izquierda del panel. Tocala.', ok: (s) => s.c.usbTapa || s.c.usb, usb: true }, { t: 'Conectá el cable USB', a: 'Tocá otra vez el puerto.', ok: (s) => s.c.usb, usb: true }, { t: 'Mirá los eventos en la computadora', a: 'Tocá “Ver computadora”.', ok: (s) => s.visto('notebook') }, { t: 'Desconectá el cable y cerrá la tapa', a: 'Tocá el puerto USB dos veces.', ok: (s) => !s.c.usb && !s.c.usbTapa, usb: true }, S.cerrarp, S.bajar, S.informar('Registro de eventos verificado. Cable retirado y gabinete cerrado.')],
    reglas: [noAbrir], cierre: 'La computadora lee mediciones y eventos sin cambiar la posición del equipo.',
  },
];
MISIONES.forEach((m) => { m.bien ??= 0; });

export const AYUDA_BOTON = {
  malf: ['MALF', 'Abre el registro de fallas del equipo.'], event: ['EVENT', 'Abre el registro de eventos.'], modo: ['MODO', 'Local: operación en terreno. Remoto: operación por telemando.'],
  cerrar: ['I, cerrar', 'Cierra el reconectador. Solo en modo Local y con el gancho arriba.'], abrir: ['O, abrir', 'Abre el reconectador.'], onoff: ['ON/OFF', 'Enciende o apaga el controlador.'], contraste: ['Contraste', 'Ajusta el contraste de la pantalla.'],
  esc: ['ESC', 'Vuelve al menú anterior.'], enter: ['ENTER', 'Entra al menú o acepta.'], arriba: ['Arriba', 'Sube en el menú.'], abajo: ['Abajo', 'Baja en el menú.'], izq: ['Izquierda', 'Vuelve.'], der: ['Derecha', 'Entra.'],
  prot: ['PROT', 'Protección por sobrecorriente en fase. Normal: ON.'], ef: ['EF', 'Falla a tierra, sobrecorriente en neutro. Normal: ON.'], sef: ['SEF', 'Falla sensitiva a tierra. Normal: OFF.'],
  ar: ['AR', 'Religamento: incluye o excluye el recierre. Normal: ON.'], hl: ['HL', 'Línea viva. Normal: OFF.'], abr: ['ABR', 'Restauración automática de alimentación.'], grp: ['GRP', 'Grupo de ajustes activo. En el 4 queda como llave.'],
};
