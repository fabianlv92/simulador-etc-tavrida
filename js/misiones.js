// Lista de seguridad y misiones. Todo el texto se puede editar acá sin tocar el resto.
export const SEGURIDAD = [
  { id: 'comunicacion', t: 'Radio y comunicación', d: 'Radio encendida y con batería. Orden recibida y repetida al Centro de Operación.', foco: 'cuerpo' },
  { id: 'ropa', t: 'Uniforme de trabajo', d: 'Camisa de manga larga prendida, pantalón largo, sin anillos, reloj ni cadenas.', foco: 'cuerpo' },
  { id: 'casco', t: 'Casco con barbijo', d: 'Sin fisuras, bien ajustado y con el barbijo prendido.', foco: 'cabeza' },
  { id: 'guantes', t: 'Guantes', d: 'Secos, sin cortes ni pinchaduras.', foco: 'manos' },
  { id: 'zapaton', t: 'Zapatón contra riesgo eléctrico', d: 'Suela entera, seca y bien atado.', foco: 'pies' },
  { id: 'cinturon', t: 'Cinturón de seguridad y correa', d: 'Costuras, hebillas y mosquetones en buen estado.', foco: 'cuerpo' },
  { id: 'companero', t: 'Compañero presente', d: 'Nunca se trabaja solo. Sostiene la escalera, vigila la zona y mantiene contacto con vos y con el Centro.', foco: 'companero' },
  { id: 'movil', t: 'Móvil estacionado con balizas', d: 'Fuera de la calzada, con freno de mano y luces titilando.', foco: 'movil' },
  { id: 'conos', t: 'Zona señalizada con conos', d: 'Un cono detrás y otro delante del móvil. Cinta alrededor del poste.', foco: 'zona' },
  { id: 'escalera', t: 'Escalera apoyada y atada', d: 'Peldaños sanos, pies firmes en el suelo y tope atado al poste.', foco: 'escalera' },
  { id: 'llave', t: 'Llave del candado', d: 'La llave del gabinete en el llavero, antes de subir. Es la que corresponde a ese candado.', foco: 'llave' },
  { id: 'pertiga', t: 'Pértiga', d: 'Limpia, seca y sin rajaduras. Tramos trabados.', foco: 'pertiga' },
  // opcional: se puede iniciar la maniobra sin tildarlo
  { id: 'lentes', t: 'Lentes de seguridad', d: 'Según la tarea: polvo, viento o riesgo de proyección de partículas.', foco: 'cabeza', opcional: true },
];

const NUM = '41576';
const S = {
  numero: { t: `Verificá el número del ETC en el poste`, a: 'Tocá “Ver número”. Tiene que coincidir con el de la orden.', ok: (s) => s.visto('numero'), suelo: true },
  subir: { t: 'Subí la escalera hasta el gabinete', a: 'Tocá “Subir”. El panel se mira de frente: desde abajo las luces parecen apagadas.', ok: (s) => s.lugar === 'arriba' },
  puerta: { t: 'Abrí la puerta del gabinete', a: 'Tocá “Abrir puerta”. Primero se abre el candado con la llave.', ok: (s) => s.c.puerta, arriba: true },
  local: { t: 'Pasá el control a modo Local', a: 'Mirá con tus ojos (tecla V) y apretá MODO hasta que prenda la luz Local.', ok: (s) => s.c.activo && s.c.modo === 'L' && !s.c.congelado, luz: 'modo' },
  remoto: { t: 'Dejá el control en modo Remoto', a: 'Apretá MODO. Así el Centro de Operación vuelve a tener telemando.', ok: (s) => s.c.activo && s.c.modo === 'R', luz: 'modo' },
  cerrarp: { t: 'Cerrá la puerta del gabinete', a: 'Tocá “Cerrar puerta”.', ok: (s) => !s.c.puerta, cierra: true },
  candado: { t: 'Llaveá el candado', a: 'Tocá “Cerrar candado”. No se baja con el gabinete sin llavear.', ok: (s) => !s.c.puerta && s.c.candado, llavea: true },
  bajar: { t: 'Bajá de la escalera', a: 'Tocá “Bajar”.', ok: (s) => ['suelo', 'indicador', 'numero', 'gancho'].includes(s.lugar), baja: true },
  indicador: (p) => ({ t: 'Mirá el indicador de posición mecánica', a: `Está debajo del reconectador: rojo es CERRADO, verde es ABIERTO.${p ? ` Tiene que verse ${p}.` : ''}`, ok: (s) => s.visto('indicador'), suelo: true }),
  informar: (msg) => ({ t: 'Informá al Centro de Operación', a: 'Tocá “Radio”.', radio: true, dice: msg, ok: (s) => s.visto('radio') }),
};
const fin = [S.remoto, S.cerrarp, S.candado, S.bajar];
const noAbrir = { ev: 'abrio', si: () => true, msg: 'Abriste el equipo sin que la orden lo pida. Dejaste usuarios sin servicio.' };

export const MISIONES = [
  {
    id: 'ordenes', titulo: 'Practicar las órdenes verbales', tema: 'Comunicación con el Centro de Operación', ini: () => ({}),
    orden: `Atento, operador. Verificación de comunicación antes de maniobrar el ETC N° ${NUM}.`, repite: ['Abro el ETC N° 41576.', 'Comunicación verificada. Atento a las órdenes.', 'Espero el corte programado.'], bien: 1, pregunta: 'Respondé al despachante',
    pasos: [{ t: 'Practicá con el Centro', a: 'Tocá “Radio” y repetí la orden tal como la escuchaste.', radio: true, resp: 'Correcto. Proceda.', ok: (s) => s.visto('radio'), pregunta: { quien: 'Centro de Operación de Distribución', voz: 'Cerrar sin tensión el seccionador N° 1205.', t: '“Cerrar sin tensión el seccionador N° 1205.”', op: ['Cerrar con tensión sin carga el seccionador N° 1205.', 'Cerrar sin tensión el seccionador N° 1205.', 'Abrir sin tensión el seccionador N° 1205.'], ok: () => 1, mal: 'La orden no se repitió tal como se dio.' } },
      { t: 'Practicá con el Centro', a: 'Tocá “Radio” y repetí la orden tal como la escuchaste.', radio: true, resp: 'Correcto. Proceda.', ok: (s) => s.visto('radio'), pregunta: { quien: 'Centro de Operación de Distribución', voz: 'Abrir con tensión sin carga el seccionador N° 1205.', t: '“Abrir con tensión sin carga el seccionador N° 1205.”', op: ['Abrir con tensión sin carga el seccionador N° 1205.', 'Abrir sin tensión el seccionador N° 1205.', 'Cerrar con tensión sin carga el seccionador N° 1205.'], ok: () => 0, mal: 'La orden no se repitió tal como se dio.' } },
      { t: 'Practicá con el Centro', a: 'Tocá “Radio” y repetí la orden tal como la escuchaste.', radio: true, resp: 'Correcto. Proceda.', ok: (s) => s.visto('radio'), pregunta: { quien: 'Centro de Operación de Distribución', voz: 'Cerrar con tensión y carga el seccionador N° 1205.', t: '“Cerrar con tensión y carga el seccionador N° 1205.”', op: ['Cerrar sin tensión el seccionador N° 1205.', 'Cerrar con tensión sin carga el seccionador N° 1205.', 'Cerrar con tensión y carga el seccionador N° 1205.'], ok: () => 2, mal: 'La orden no se repitió tal como se dio.' } },
      { t: 'Elegí la orden que corresponde', a: 'Tocá “Radio”. Pensá si el componente tiene tensión y carga.', radio: true, resp: 'Correcto. Proceda.', ok: (s) => s.visto('radio'), pregunta: { quien: 'Seccionador a cuchilla con tensión y carga', t: '¿Con qué orden se abre?', op: ['Abrir con tensión sin carga el seccionador N° 1205.', 'Abrir con equipo LoadBuster el seccionador N° 1205.', 'Abrir sin tensión el seccionador N° 1205.'], ok: () => 1, mal: 'Un seccionador a cuchilla con tensión y carga se abre con equipo LoadBuster.' } },
      { t: 'Practicá con el Centro', a: 'Tocá “Radio” y repetí la orden tal como la escuchaste.', radio: true, resp: 'Correcto. Proceda.', ok: (s) => s.visto('radio'), pregunta: { quien: 'Centro de Operación de Distribución', voz: 'Comprobar ausencia de tensión, cortocircuitar y aterrar la línea, y luego autorizar los trabajos.', t: '“Comprobar ausencia de tensión, cortocircuitar y aterrar la línea, y luego autorizar los trabajos.”', op: ['Cortocircuitar la línea y autorizar los trabajos.', 'Autorizar los trabajos y después aterrar la línea.', 'Comprobar ausencia de tensión, cortocircuitar y aterrar la línea, y luego autorizar los trabajos.'], ok: () => 2, mal: 'La orden no se repitió tal como se dio.' } },
      { t: 'Cerrá la comunicación', a: 'Tocá “Radio”.', radio: true, resp: 'Recibido. Quede a la espera.', ok: (s) => s.visto('radio'), pregunta: { quien: 'Terminaste la maniobra', t: '¿Qué le decís al Centro?', op: ['Listo, me retiro.', 'Maniobra terminada. Aguardo nuevas instrucciones.', 'Después les aviso cómo quedó.'], ok: () => 1, mal: 'Al terminar se comunica el resultado y se aguardan nuevas instrucciones.' } }],
    reglas: [], cierre: 'Toda orden se repite antes de ejecutar y se confirma al terminar. Nombrá siempre el tipo de componente y su número, y decí si está con o sin tensión y carga.',
  },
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
      { t: 'Abrí el reconectador', a: 'Apretá el botón verde O. Tiene que prender la luz Abierto.', ok: (s) => !s.c.cerrado, luz: 'abrir', orden: { orden: `Recibido, ETC abierto. Cerrar en forma local el ETC N° ${NUM}.`, repite: ['Cerrar con pértiga el ETC N° 41576.', 'Abrir en forma local el ETC N° 41576.', 'Cerrar en forma local el ETC N° 41576.'], bien: 2 } },
      { t: 'Cerrá el reconectador', a: 'Apretá el botón rojo I. Tiene que prender la luz Cerrado.', ok: (s) => s.c.cerrado, luz: 'cerrar' },
      ...fin, S.indicador('CERRADO'), S.informar('ETC cerrado, en Remoto y con el indicador en rojo.')],
    reglas: [{ ev: 'rechazo', si: (s, d) => d === 'remoto', msg: 'Con el control en Remoto el panel no cierra. Primero pasá a Local.' }],
    cierre: 'Local es para operar en terreno. Al terminar siempre se devuelve a Remoto.',
  },
  {
    id: 'bloqueo', titulo: 'Bloquear con pértiga', tema: 'Apertura y bloqueo de forma local', ini: () => ({}),
    orden: `Trabajo programado aguas abajo. Abrir y bloquear con pértiga el ETC N° ${NUM}.`, repite: ['Abrir y bloquear con pértiga el ETC N° 41576.', 'Abrir desde el controlador el ETC N° 41576.', 'Abrir y bloquear con pértiga el ETC N° 41756.'],
    pasos: [S.numero, { t: 'Bajá el gancho amarillo con la pértiga', a: 'Tocá “Usar pértiga” y después “Bajar gancho”.', ok: (s) => s.c.gancho, suelo: true }, S.indicador('ABIERTO'), S.subir, S.puerta, S.local,
      { t: 'Comprobá que no se puede cerrar', a: 'Apretá el botón rojo I. Con el gancho abajo el equipo tiene que quedar abierto.', ok: (s) => s.hubo('rechazo', 'gancho'), luz: 'cerrar', conGancho: true },
      ...fin, { ...S.informar('Comprobar ausencia de tensión, cortocircuitar y aterrar la línea, y luego autorizar los trabajos.'), pregunta: { t: 'ETC abierto y bloqueado. ¿Qué falta antes de autorizar los trabajos sin tensión?', op: ['Nada, alcanza con el ETC bloqueado', 'Comprobar ausencia de tensión, cortocircuitar y aterrar la línea', 'Avisar a la cuadrilla que ya puede empezar'], ok: () => 1, mal: 'Quisiste autorizar trabajos sin comprobar ausencia de tensión ni aterrar la línea.' } }],
    reglas: [{ ev: 'gancho', si: (s, d) => d === false, msg: 'Sacaste el bloqueo con el trabajo en curso.' }],
    cierre: 'Con el gancho abajo no cierra ni el telemando ni el controlador. El bloqueo no reemplaza la prueba de ausencia de tensión ni la puesta a tierra temporaria, y todo se anota en la planilla “Control de Puesta sin Tensión”.',
  },
  {
    id: 'desbloqueo', titulo: 'Sacar el bloqueo y cerrar', tema: 'Apertura y bloqueo de forma local', ini: () => ({ cerrado: false, gancho: true, alarma: true }),
    orden: `Trabajo terminado y personal retirado. Retirar el bloqueo y cerrar en forma local el ETC N° ${NUM}.`, repite: ['Retirar el bloqueo del ETC N° 41576 y dejarlo abierto.', 'Mantener bloqueado el ETC N° 41576.', 'Retirar el bloqueo y cerrar en forma local el ETC N° 41576.'], bien: 2,
    pasos: [S.numero, { ...S.informar('Línea liberada y en condiciones de recibir tensión. Proceda.'), t: 'Confirmá por radio que la línea está liberada', pregunta: { t: '¿Qué tiene que estar confirmado antes de dar tensión?', op: ['Personal, herramientas y puesta a tierra temporaria retirados', 'Que haya pasado el horario del corte', 'Que el controlador esté en Remoto'], ok: () => 0, mal: 'Antes de dar tensión hay que confirmar el retiro del personal, las herramientas y la puesta a tierra.' } }, { t: 'Subí el gancho amarillo con la pértiga', a: 'Tocá “Usar pértiga” y después “Subir gancho”.', ok: (s) => !s.c.gancho, suelo: true }, S.subir, S.puerta, S.local, { t: 'Cerrá el reconectador', a: 'Apretá el botón rojo I.', ok: (s) => s.c.cerrado, luz: 'cerrar' }, ...fin, S.indicador('CERRADO'), S.informar('Bloqueo retirado. ETC cerrado y en Remoto.')],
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
    pasos: [S.numero, S.subir, S.puerta, { t: 'Apretá el botón ON/OFF', a: 'Está a la izquierda, debajo de la pantalla.', ok: (s) => s.c.energia !== 'off', luz: 'onoff' }, { t: 'Esperá a que encienda', a: 'Tarda unos 30 segundos.', ok: (s) => s.c.activo, espera: true }, ...fin, S.indicador('CERRADO'), S.informar('Controlador encendido, en Remoto. ETC cerrado.')],
    reglas: [noAbrir], cierre: 'Luces normales: Protección ON, Falla a tierra ON, Falla sensitiva OFF, Religamento ON, Línea viva OFF y el grupo activo.',
  },
  {
    id: 'recierre', titulo: 'Probar el cierre tras una actuación', tema: 'Exclusión de recierre', ini: () => ({ cerrado: false, bloqueo: true, protActiva: true }),
    orden: `El ETC N° ${NUM} actuó y quedó abierto. Línea recorrida sin novedad. Probar el cierre por única vez, con el recierre excluido.`, repite: ['Cerrar el ETC N° 41576 con el recierre incluido.', 'Probar el cierre del ETC N° 41576 con el recierre excluido.', 'Pasar al grupo 4 el ETC N° 41576.'], bien: 1,
    pasos: [S.numero, S.subir, S.puerta, S.local, { t: 'Excluí el recierre', a: 'Apretá AR hasta que prenda Off en Religamento.', ok: (s) => !s.c.ar, luz: 'ar' }, { t: 'Cerrá el reconectador', a: 'Apretá el botón rojo I.', ok: (s) => s.c.cerrado, luz: 'cerrar' }, { t: 'Esperá y confirmá que queda cerrado', a: 'Mirá la luz Cerrado unos segundos.', ok: (s) => s.c.cerrado && s.tPaso > 4, quedaCerrado: true }, { t: 'Volvé a incluir el recierre', a: 'Apretá AR hasta que prenda On.', ok: (s) => s.c.ar, luz: 'ar' }, ...fin, S.indicador('CERRADO'), S.informar('Cierre satisfactorio. Recierre incluido y ETC en Remoto.')],
    reglas: [{ ev: 'cerro', si: (s) => s.c.ar, msg: 'Cerraste con el recierre incluido. Si la falla sigue, el equipo recierra sobre ella varias veces.' }],
    cierre: 'El cierre de prueba se hace una sola vez y con el recierre excluido. Si vuelve a abrir, no se insiste: se recorre la línea hasta ubicar la avería.',
  },
  {
    id: 'metodo1', titulo: 'Control congelado, método 1', tema: 'Reinicio con el botón ON/OFF', ini: () => ({ congelado: 1 }),
    orden: `El ETC N° ${NUM} no responde al telemando. Verificar y reiniciar el controlador.`, repite: ['Verificar y reiniciar el controlador del ETC N° 41576.', 'Abrir con pértiga el ETC N° 41576.', 'Reiniciar el controlador del ETC N° 41567.'],
    pasos: [S.numero, S.subir, S.puerta, { t: 'Comprobá si responde', a: 'Apretá MODO y mirá si cambia la luz.', ok: (s) => s.hubo('sinrespuesta') || !s.c.congelado, luz: 'modo' }, { t: 'Apagá con ON/OFF', a: 'Apretá ON/OFF y esperá a que se apague.', ok: (s) => s.c.energia === 'off', luz: 'onoff' }, { t: 'Aguardá unos segundos', a: 'No vuelvas a apretar todavía.', ok: (s) => s.tPaso > 4 }, { t: 'Encendé con ON/OFF', a: 'Apretá ON/OFF y esperá unos 30 segundos.', ok: (s) => s.c.activo, luz: 'onoff' }, S.local, ...fin, S.indicador('CERRADO'), S.informar('Controlador reiniciado y operativo. ETC cerrado y en Remoto.')],
    reglas: [noAbrir], cierre: 'Después de un congelamiento la posición se confirma siempre con el indicador mecánico.',
  },
  {
    id: 'metodo2', titulo: 'Control congelado, método 2', tema: 'Reinicio con las llaves TM', ini: () => ({ congelado: 2 }),
    orden: `El ETC N° ${NUM} no responde al telemando. Verificar y reiniciar el controlador.`, repite: ['Pasar al grupo 4 el ETC N° 41576.', 'Verificar y reiniciar el controlador del ETC N° 41576.', 'Cerrar en forma local el ETC N° 41576.'], bien: 1,
    pasos: [S.numero, S.subir, S.puerta, { t: 'Probá apagar con ON/OFF', a: 'Es el método 1. Mirá si reacciona.', ok: (s) => s.hubo('sinrespuesta', 'onoff') || !s.c.congelado, luz: 'onoff' }, { t: 'Bajá todas las llaves TM', a: 'Están abajo a la izquierda: CA1, CA2 y Batería.', ok: (s) => !s.c.alimentado, tm: true }, { t: 'Subí todas las llaves TM', a: 'Las tres tienen que quedar arriba.', ok: (s) => s.c.tm.ca1 && s.c.tm.ca2 && s.c.tm.bat, tm: true }, { t: 'Encendé con ON/OFF', a: 'Apretá ON/OFF y esperá unos 30 segundos.', ok: (s) => s.c.activo, luz: 'onoff' }, S.local, ...fin, S.indicador('CERRADO'), S.informar('Controlador reiniciado con las llaves TM. ETC cerrado y en Remoto.')],
    reglas: [noAbrir], cierre: 'Si queda una sola fuente arriba, el control sigue alimentado y no se reinicia. Hay que bajar las tres.',
  },
  {
    id: 'pertiga', titulo: 'Abrir con pértiga', tema: 'El mando local no responde', ini: () => ({ congelado: 3 }),
    orden: `No se pudo operar por telemando y el controlador ya fue reiniciado. Abrir en forma local el ETC N° ${NUM}.`, repite: ['Abrir en forma local el ETC N° 41576.', 'Abrir con pértiga el ETC N° 41576.', 'Cerrar en forma local el ETC N° 41576.'],
    pasos: [S.numero, S.subir, S.puerta, { t: 'Comprobá si responde el panel', a: 'Apretá MODO y mirá si cambia la luz.', ok: (s) => s.hubo('sinrespuesta') || !s.c.congelado, luz: 'modo' }, S.cerrarp, S.candado, S.bajar,
      { ...S.informar('Se pasa a operación manual.'), pregunta: { t: '¿Qué informás?', op: ['El ETC quedó abierto', 'La maniobra local eléctrica no fue satisfactoria', 'Procedo a abrir con pértiga por mi cuenta'], ok: () => 1, mal: 'Se informa el resultado y se espera la orden. La pértiga la ordena el despachante.' }, orden: { orden: `Abrir con pértiga el ETC N° ${NUM}.`, repite: ['Abrir en forma local el ETC N° 41576.', 'Bypassear el ETC N° 41576.', 'Abrir con pértiga el ETC N° 41576.'], bien: 2 } },
      { t: 'Bajá el gancho amarillo con la pértiga', a: 'Tocá “Usar pértiga” y después “Bajar gancho”.', ok: (s) => s.c.gancho, suelo: true }, S.indicador('ABIERTO'), S.informar('ETC abierto con pértiga. Queda indisponible y señalizado en el SCADA.')],
    reglas: [{ ev: 'gancho', si: (s, d) => d && s.paso < 8, msg: 'Usaste la pértiga antes de recibir la orden.' }],
    cierre: 'El orden es telemando, después local eléctrica y por último pértiga. Abierto con pértiga, el equipo queda indisponible hasta que lo revisen. Si hubiera que cerrar en ese estado, se cierra el bypass y se bloquea el equipo.',
  },
  {
    id: 'precaucion', titulo: 'Trabajo con tensión', tema: 'Estado de Precaución', ini: () => ({}),
    orden: `Trabajo con tensión aguas abajo, en Estado de Precaución. Sin telemando para el recierre. Excluir en forma local el recierre del ETC N° ${NUM}.`, repite: ['Abrir en forma local el ETC N° 41576.', 'Excluir en forma local el recierre del ETC N° 41576.', 'Incluir en forma local el recierre del ETC N° 41576.'], bien: 1,
    pasos: [S.numero, S.subir, S.puerta, S.local, { t: 'Excluí el recierre', a: 'Apretá AR hasta que prenda Off en Religamento.', ok: (s) => !s.c.ar, luz: 'ar' }, ...fin,
      { ...S.informar('Recierre excluido. Se autoriza el trabajo con tensión.'), orden: { orden: `Trabajo con tensión terminado y personal retirado. Incluir en forma local el recierre del ETC N° ${NUM}.`, repite: ['Incluir en forma local el recierre del ETC N° 41576.', 'Cerrar en forma local el ETC N° 41576.', 'Excluir en forma local el recierre del ETC N° 41576.'], bien: 0 } },
      S.subir, S.puerta, S.local, { t: 'Volvé a incluir el recierre', a: 'Apretá AR hasta que prenda On.', ok: (s) => s.c.ar, luz: 'ar' }, ...fin, S.indicador('CERRADO'), S.informar('Recierre incluido. ETC cerrado y en Remoto.')],
    reglas: [noAbrir], cierre: 'En Estado de Precaución el recierre va excluido durante todo el trabajo. Si no se puede excluir, el trabajo con tensión se suspende.',
  },
  {
    id: 'inspeccion', titulo: 'Inspeccionar y avisar', tema: 'Inspección visual y registro de fallas', ini: () => ({ malf: true, fallas: [{ h: new Date(), texto: 'Batería: tensión baja' }] }),
    orden: `Inspección visual del ETC N° ${NUM}. Informar cualquier anomalía. Sin maniobras.`, repite: ['Abrir en forma local el ETC N° 41576 e inspeccionar.', 'Cambiar la batería del ETC N° 41576.', 'Inspección visual del ETC N° 41576, sin maniobras.'], bien: 2,
    pasos: [S.numero, { ...S.indicador('CERRADO'), a: 'Está debajo del reconectador. De paso mirá aisladores, bornes, descargadores y cables: sin golpes, corrosión ni conexiones flojas.' }, S.subir, S.puerta,
      { t: 'Revisá las llaves TM y el gabinete', a: 'Tocá “Ver llaves TM”. Buscá suciedad, insectos, humedad y cables o bornes flojos.', ok: (s) => s.vista === 'tm' && s.tPaso > 3, tm: true },
      { t: 'Mirá el registro de fallas', a: 'La luz MALF está prendida. Apretá MALF y leé la pantalla.', ok: (s) => s.hubo('boton', 'malf') && s.tPaso > 2, luz: 'malf' }, S.cerrarp, S.candado, S.bajar,
      { ...S.informar('Se carga el reclamo para Mantenimiento de Equipos.'), pregunta: { t: '¿Qué anomalía encontraste?', op: ['El ETC está abierto', 'Un aislador roto', 'La batería con tensión baja'], ok: () => 2, mal: 'La anomalía informada no es la que figura en el registro de fallas.' } }],
    reglas: [noAbrir, { ev: 'ajuste', si: () => true, msg: 'Cambiaste un ajuste durante una inspección sin maniobras.' }],
    cierre: 'El operador detecta y avisa. Panel, batería y módulo de potencia van a Mantenimiento de Equipos; poste, herrajes y descargadores de línea, a Mantenimiento de Líneas; la comunicación, al centro que controla la red (NOC).',
  },
  {
    id: 'usb', titulo: 'Conectar la computadora', tema: 'Puerto USB del panel', // eventos de ejemplo, con los nombres que usa el registro simulado; el más nuevo va primero
    ini: () => ({ eventos: [[42, 'Modo Remoto por MMI'], [44, 'Cerrado por MMI'], [44, 'Orden de cierre por MMI'], [47, 'Abierto por MMI'], [47, 'Orden de apertura por MMI'], [49, 'Modo Local por MMI']].map(([min, texto]) => ({ h: new Date(Date.now() - min * 60000), texto })) }),
    orden: `Conectar la computadora al ETC N° ${NUM} y verificar el registro de eventos.`, repite: ['Conectar la computadora y cambiar el ajuste del ETC N° 41576.', 'Abrir en forma local el ETC N° 41576.', 'Conectar la computadora al ETC N° 41576 y verificar los eventos.'], bien: 2,
    pasos: [S.numero, S.subir, S.puerta, { t: 'Abrí la tapa del puerto USB', a: 'Está abajo a la izquierda del panel. Tocala.', ok: (s) => s.c.usbTapa || s.c.usb, usb: true }, { t: 'Conectá el cable USB', a: 'Tocá otra vez el puerto.', ok: (s) => s.c.usb, usb: true, conectar: true }, { t: `Elegí el ETC ${NUM} en el TELARM`, a: `En la lista de la izquierda tocá ${NUM}, dentro de SRO 05.`, ok: (s) => s.c.telarm.sel === NUM, pc: 1 },
      { t: 'Conectá el TELARM al equipo', a: 'En la pantalla de la computadora tocá “Conectar”.', ok: (s) => s.c.telarm.con, pc: 2 }, { t: 'Mirá los eventos en la computadora', a: 'En “Registros” tocá “Eventos” y leé la lista.', ok: (s) => s.visto('notebook'), pc: 3 }, { t: 'Desconectá el cable y cerrá la tapa', a: 'Tocá “Ver panel” y después el puerto USB dos veces.', ok: (s) => !s.c.usb && !s.c.usbTapa, usb: true }, S.cerrarp, S.candado, S.bajar, S.informar('Registro de eventos verificado. Cable retirado y gabinete cerrado.')],
    reglas: [noAbrir], cierre: 'La computadora lee mediciones y eventos sin cambiar la posición del equipo.',
  },
];
MISIONES.forEach((m) => { m.bien ??= 0; });

// Si el operador se salió del camino (cerró la puerta, sacó el cable, apagó el control), devuelve
// la indicación para volver al paso actual. Devuelve null cuando el paso se puede hacer tal como está escrito.
export function comoSeguir(s, p) {
  const c = s.c, arriba = s.lugar === 'arriba';
  // antes de bajar: sin cable, con la puerta cerrada y el candado llaveado
  const cable = c.usb ? 'Antes de cerrar sacá el cable. Tocá el puerto USB.' : null, falta = !arriba ? null : c.puerta ? cable || 'Antes de bajar cerrá el gabinete. Tocá “Cerrar puerta”.' : c.candado ? null : 'Falta llavear el candado. Tocá “Cerrar candado”.';
  if (p.baja) return falta;
  if (p.cierra) return cable;
  if (p.llavea) return c.puerta ? falta : null;
  const gancho = (abajo) => (arriba ? falta || `Hay que ${abajo ? 'bajar' : 'subir'} el gancho amarillo. Tocá “Bajar” para ir al suelo.` : s.lugar === 'gancho' ? `Tocá “${abajo ? 'Bajar' : 'Subir'} gancho”.` : `Tocá “Usar pértiga” y después “${abajo ? 'Bajar' : 'Subir'} gancho”.`);
  if (p.suelo || p.radio) {
    if (arriba) return falta || 'Este paso se hace desde el suelo. Tocá “Bajar”.';
    return p.radio && s.lugar === 'gancho' ? 'Tocá “Guardar pértiga” y después “Radio”.' : null;
  }
  const reabierto = p.quedaCerrado && !c.cerrado, cerrar = p.luz === 'cerrar' || reabierto;
  if (p.conGancho && !c.gancho) return gancho(true);
  if (cerrar && !p.conGancho && c.gancho) return gancho(false);
  const panel = p.luz || p.tm || p.usb || p.pc || reabierto || (p.espera && c.energia !== 'arrancando');
  if (!panel && !p.arriba) return null;
  if (!arriba) return 'Este paso se hace en el gabinete. Tocá “Subir”.';
  if (!panel) return null;
  if (!c.puerta) return 'La puerta está cerrada. Tocá “Abrir puerta” para seguir.';
  if (p.tm || p.usb && !p.conectar) return null;
  if (p.conectar || p.pc) {
    if (!c.usb) { if (!c.usbTapa) return 'La tapa del puerto USB está cerrada. Tocá el puerto para abrirla y otra vez para conectar el cable.'; if (p.pc) return 'El cable está desconectado. Tocá el puerto USB para conectarlo.'; }
    if (p.conectar) return null;
  }
  if (p.pc && c.activo) {
    if (s.vista !== 'nb') return 'Tocá “Ver computadora”.';
    if (p.pc > 1 && c.telarm.sel !== NUM) return `Elegiste otro equipo. En la lista de la izquierda tocá ${NUM}.`;
    return p.pc > 2 && !c.telarm.con ? 'El TELARM está desconectado. Tocá “Conectar” en la pantalla.' : null;
  }
  if (p.luz === 'onoff' ? c.energia === 'off' && !c.alimentado : !c.activo) {
    if (!c.alimentado) return 'El control quedó sin alimentación. Tocá “Ver llaves TM” y subí las llaves.';
    return c.energia === 'off' ? 'El control está apagado. Apretá ON/OFF para encenderlo.' : 'Esperá a que el control termine de apagar o encender.';
  }
  if (c.modo !== 'L' && !c.congelado && (['ar', 'grp'].includes(p.luz) || cerrar)) return 'El control está en Remoto. Apretá MODO para pasar a Local.';
  return reabierto ? 'El equipo está abierto. Apretá el botón rojo I para cerrarlo.' : null;
}

export const AYUDA_BOTON = {
  malf: ['MALF', 'Abre el registro de fallas del equipo.'], event: ['EVENT', 'Abre el registro de eventos.'], modo: ['MODO', 'Local: operación en terreno. Remoto: operación por telemando.'],
  cerrar: ['I, cerrar', 'Cierra el reconectador. Solo en modo Local y con el gancho arriba.'], abrir: ['O, abrir', 'Abre el reconectador.'], onoff: ['ON/OFF', 'Enciende o apaga el controlador.'], contraste: ['Contraste', 'Ajusta el contraste de la pantalla.'],
  esc: ['ESC', 'Vuelve al menú anterior.'], enter: ['ENTER', 'Entra al menú o acepta.'], arriba: ['Arriba', 'Sube en el menú.'], abajo: ['Abajo', 'Baja en el menú.'], izq: ['Izquierda', 'Vuelve.'], der: ['Derecha', 'Entra.'],
  prot: ['PROT', 'Protección por sobrecorriente en fase. Normal: ON.'], ef: ['EF', 'Falla a tierra, sobrecorriente en neutro. Normal: ON.'], sef: ['SEF', 'Falla sensitiva a tierra. Normal: OFF.'],
  ar: ['AR', 'Religamento: incluye o excluye el recierre. Normal: ON.'], hl: ['HL', 'Línea viva. Normal: OFF.'], abr: ['ABR', 'Restauración automática de alimentación.'], grp: ['GRP', 'Grupo de ajustes activo. En el 4 queda como llave.'],
};
