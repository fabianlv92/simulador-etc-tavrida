# Simulador ETC Tavrida

Elaborado por Ing. Fabián Lovera, funcionario de la Dirección Ejecutiva de Proyectos de Redes Inteligentes.

Simulador 3D para practicar la operación del reconectador Tavrida (gabinete RC5_4) en una red de distribución. Corre en el navegador, en computadora o celular, sin instalar nada.

## Qué se practica

Antes de cada maniobra hay que repetir la orden del despachante y tildar los 12 puntos obligatorios, entre ellos un compañero presente, de la lista de seguridad (los lentes son opcionales). Después se trabaja con el operador en la ruta: leer el número y el indicador, usar la pértiga, subir la escalera, abrir el gabinete, tocar los botones, mover las llaves TM y conectar la computadora por USB.

| Misión | Procedimiento |
| --- | --- |
| Practicar las órdenes verbales | Comunicación con el Centro de Operación |
| Leer la posición real | Indicador de posición mecánica |
| Abrir y cerrar en forma local | Manipulación básica del controlador |
| Bloquear con pértiga | Apertura y bloqueo de forma local |
| Sacar el bloqueo y cerrar | Apertura y bloqueo de forma local |
| Cambiar al grupo 4 | Cambio de grupo de forma local |
| Encender el controlador | Controlador apagado |
| Probar el cierre tras una actuación | Exclusión de recierre |
| Control congelado, método 1 | Reinicio con el botón ON/OFF |
| Control congelado, método 2 | Reinicio con las llaves TM |
| Abrir con pértiga | El mando local no responde |
| Trabajo con tensión | Estado de Precaución |
| Inspeccionar y avisar | Inspección visual y registro de fallas |
| Conectar la computadora | Puerto USB del panel |

En «Ver cómo se hace» el operador hace solo cada maniobra, de forma correcta, y se explica cada paso con el documento que lo respalda. Se puede pausar, adelantar o salir y practicarla.

La práctica libre permite probar todo y provocar fallas o congelamientos con «Simular».

## Cómo abrirlo en una computadora

El navegador no deja cargar los modelos si se abre `index.html` con doble clic. Desde esta carpeta:

```
python3 -m http.server 8000
```

y abrir <http://localhost:8000>.

## Voces

En Microsoft Edge el operador habla con la voz masculina de español de Paraguay del navegador. En los demás navegadores usa los audios incluidos, que son sintéticos y de acento neutro. Para poner grabaciones propias, reemplazá los `.mp3` de `assets/voz/` con el mismo nombre y cambiá `VOZ_GRABADA` a `true` en `js/frases.js`.

## Página web

Se publica con GitHub Pages desde la rama `main`, carpeta raíz: <https://fabianlv92.github.io/simulador-etc-tavrida/>. Cada cambio en `main` actualiza la página a los pocos minutos.

## Qué archivo cambiar

| Para cambiar | Archivo |
| --- | --- |
| Lista de seguridad, misiones, pasos y textos de ayuda | `js/misiones.js` |
| Comportamiento del controlador | `js/control.js` |
| Número del poste, panel, gabinete y poste | `js/equipo.js` |
| Operador y equipos de protección | `js/operador.js` |
| Frases, respuestas del Centro y voces | `js/frases.js`, audios en `assets/voz/` |
| Demostración automática y explicaciones de cada paso | `js/demo.js` |
| Pantalla del TELARM en la computadora | `js/telarm.js` |
| Sonidos y efecto de radio | `js/sonido.js` |
| Ruta, vehículos, cielo y vegetación | `js/mundo.js` |

## Alcance

Es material de práctica. No reemplaza los instructivos vigentes ni la autorización del Centro de Operación. Las pantallas del display y del programa de la computadora son una aproximación: los documentos de referencia muestran solo algunas.

## Créditos

- Personaje: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), licencia MIT, con ropa y equipos modificados.
- Motor 3D: [three.js](https://threejs.org), licencia MIT, copia en `vendor/`.
- Voces incluidas: generadas con [Supertonic 3](https://huggingface.co/Supertone/supertonic-3), modelo con licencia OpenRAIL-M.
- Letra de los globos: Comic Neue, licencia OFL.
- Textura de pasto: opengameart.org, a través de los ejemplos de three.js, CC BY 3.0, modificada.
- El resto de los modelos y texturas se hizo para este simulador.

## En el celular

Funciona en vertical y en horizontal; al girar el teléfono la escena ocupa toda la ventana. En Android hay un botón "Pantalla completa". En iPhone, Safari no permite ocultar su barra desde la página: con Compartir y "Agregar a inicio" se abre desde el ícono, sin la barra.

El sonido va siempre activado y empieza con el primer toque.
