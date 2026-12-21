# Hito 1 — Mis lecturas de punta a punta

> **Estado:** borrador (2026-12-21). Tareas: `hito-1.tareas.yaml`. Objetivo,
> criterios de salida y demo funcional: `../hitos.md`.

## Objetivo

Construir «Mis lecturas» completo en local: el servicio con la API y el fichero de datos de
`diseno.md`, y una página principal desde la que se cumplen los cuatro casos de uso de `producto.md`.
Las dependencias ya están instaladas desde el hito 0: ninguna tarea añade otra. Si una tarea necesita
una que falta, la sesión no la añade y lo dice.

## Servicio y API

Lo que construye T-01 y usan todas las demás.

- **Arranque:** `uv run mis-lecturas` arranca el servicio. Escucha solo en `127.0.0.1`, en el puerto
  8000 o en el de la variable `MIS_LECTURAS_PUERTO`.
- **Datos:** el fichero SQLite es el de la variable `MIS_LECTURAS_DATOS` o, sin ella, uno dentro de
  una carpeta del proyecto que git ignora. Si no existe, se crea vacío.
- **API:** las cinco rutas, sus errores y la tabla de estados del libro, tal como las define
  `diseno.md` §API, sin añadir ni quitar nada.
- **Web:** si existe la web construida (la carpeta que deja `npm run build`), el servicio sirve sus
  ficheros tal cual, y cualquier otra ruta que no empiece por `/api` ni sea uno de esos ficheros
  devuelve su `index.html`. Si no existe, `/` responde 404 con un texto que dice que falta construir la
  web.
- **Fechas en los tests:** «hoy» se puede fijar en los tests, que nunca dependen del reloj real.

## Página principal

Lo que construye T-02 y amplían T-03 y T-04. Hay una sola página, en `/`, con este orden de arriba
abajo:

1. El encabezado «Mis lecturas» y el recuento: «Este año llevas N libros leídos» (en singular, «1
   libro leído»), con el `total` de `GET /api/resumen`.
2. El formulario para añadir (lo añade T-03).
3. «Pendientes»: cada libro con su título, su autor y el botón «Marcar como leído».
4. «Leídos»: cada libro con su título, su autor, su fecha de lectura en `DD/MM/AAAA` y el botón
   «Devolver a pendiente».

El orden de cada lista es el que da `GET /api/libros`. Una lista sin libros dice «Ninguno todavía».
Los títulos y los autores se pintan siempre como texto. Los datos de la página son los de las dos
rutas `GET` juntas: «llegan los datos» cuando han respondido las dos, y «falla la carga» si falla
cualquiera.

### Estados de la página

La página empieza en Cargando al abrirse. «Pide los datos» quiere decir pedir otra vez `GET
/api/libros` y `GET /api/resumen`. Mientras está en Cargando tras haber mostrado datos, sigue
mostrando los anteriores; la primera vez, muestra «Cargando…». «Llegan los datos» y «Falla la carga»
se refieren siempre a la última vez que se pidieron los datos; si llega la respuesta de una petición
anterior, se ignora.

| Estado | Llegan los datos, con algún libro | Llegan los datos, sin ningún libro | Falla la carga | Se pulsa «Reintentar» | Se pulsa «Marcar como leído» o «Devolver a pendiente» | El cambio se guarda (200) | El cambio no se guarda (404 u otro fallo) | Se añade un libro |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Cargando | Muestra el recuento y las dos listas; pasa a Con datos | Muestra el recuento y «Aún no hay libros. Añade el primero»; pasa a Vacía | Muestra «No se pudieron cargar tus libros» y el botón «Reintentar»; pasa a Con error | Se ignora; sigue en Cargando | Se ignora, porque los botones están desactivados; sigue en Cargando | Se ignora; sigue en Cargando | Se ignora; sigue en Cargando | Pide los datos otra vez; sigue en Cargando |
| Vacía | Se ignora; sigue en Vacía | Se ignora; sigue en Vacía | Se ignora; sigue en Vacía | Se ignora; sigue en Vacía | Se ignora, porque no hay libros; sigue en Vacía | Se ignora; sigue en Vacía | Se ignora; sigue en Vacía | Pide los datos; pasa a Cargando |
| Con datos | Se ignora; sigue en Con datos | Se ignora; sigue en Con datos | Se ignora; sigue en Con datos | Se ignora; sigue en Con datos | Envía el cambio de ese libro y desactiva los botones de las listas; pasa a Guardando | Se ignora; sigue en Con datos | Se ignora; sigue en Con datos | Pide los datos; pasa a Cargando |
| Guardando | Se ignora; sigue en Guardando | Se ignora; sigue en Guardando | Se ignora; sigue en Guardando | Se ignora; sigue en Guardando | Se ignora, porque los botones están desactivados; sigue en Guardando | Pide los datos; pasa a Cargando | Muestra debajo del recuento «Ese libro ya no existe» (404) o «No se pudo guardar el cambio. Inténtalo de nuevo» (otro fallo) y pide los datos; pasa a Cargando | Pide los datos cuando se resuelva el cambio; sigue en Guardando |
| Con error | Se ignora; sigue en Con error | Se ignora; sigue en Con error | Se ignora; sigue en Con error | Quita el mensaje y pide los datos; pasa a Cargando | Se ignora, porque no hay listas; sigue en Con error | Se ignora; sigue en Con error | Se ignora; sigue en Con error | Pide los datos; pasa a Cargando |

El mensaje de un cambio que no se guardó se muestra siempre debajo del recuento (si el recuento no
está a la vista, en su sitio, debajo del encabezado), pase la página a Con datos, Vacía o Con error,
y sigue a la vista hasta la siguiente acción del lector.

## Añadir libros

Lo que construye T-03: un formulario encima de las listas, con los campos «Título» y «Autor» (cada
uno con su etiqueta visible) y el botón «Añadir». Intro en cualquiera de los dos campos equivale a
pulsar «Añadir». Un campo «vacío» es el que está vacío o solo tiene espacios.

### Estados del formulario

| Estado | Se pulsa «Añadir» con los dos campos rellenos | Se pulsa «Añadir» con algún campo vacío | La API responde 201 | La API responde 422 | Falla el envío (otro código o sin respuesta) |
| --- | --- | --- | --- | --- | --- |
| Listo | Envía `POST /api/libros` y desactiva «Añadir»; pasa a Enviando | No envía nada y dice junto a cada campo vacío qué falta; pasa a Con error | Se ignora; sigue en Listo | Se ignora; sigue en Listo | Se ignora; sigue en Listo |
| Enviando | Se ignora, porque «Añadir» está desactivado; sigue en Enviando | Se ignora, porque «Añadir» está desactivado; sigue en Enviando | Vacía los dos campos, pone el foco en «Título», reactiva «Añadir» y la página recibe «Se añade un libro»; pasa a Listo | Muestra el mensaje de la API, conserva lo escrito y reactiva «Añadir»; pasa a Con error | Muestra «No se pudo añadir el libro. Inténtalo de nuevo», conserva lo escrito y reactiva «Añadir»; pasa a Con error |
| Con error | Quita los mensajes, envía `POST /api/libros` y desactiva «Añadir»; pasa a Enviando | Cambia los mensajes por lo que falta ahora; sigue en Con error | Se ignora; sigue en Con error | Se ignora; sigue en Con error | Se ignora; sigue en Con error |

## Título con el año

Lo que cambia T-04. T-02 deja el `<title>` de la página principal en «Mis lecturas». T-04 lo cambia
a «Mis lecturas · AAAA», con el `anio` de `GET /api/resumen`. Mientras no ha llegado ninguna
respuesta, o si falla antes de que llegue alguna, el título sigue siendo «Mis lecturas»; una vez
puesto el año, se conserva mientras se vuelve a pedir el resumen y si esa petición falla.

### Estados del título

Como en «Estados de la página», «Llega la respuesta» y «Falla la petición» se refieren siempre a la
última vez que se pidió el resumen; si llega la respuesta de una petición anterior, se ignora y el
título no cambia.

| Estado | Se pide el resumen | Llega la respuesta | Falla la petición |
| --- | --- | --- | --- |
| Sin año | Sigue «Mis lecturas»; sigue en Sin año | Pone «Mis lecturas · AAAA» con su `anio`; pasa a Con año | Sigue «Mis lecturas»; sigue en Sin año |
| Con año | Conserva el título con el año; sigue en Con año | Pone el `anio` de esa respuesta; sigue en Con año | Conserva el último año recibido; sigue en Con año |

## Validación funcional

- ✅ Los tests del servicio y de la API pasan — `uv run --frozen pytest`
- ✅ El código Python pasa el lint — `uv run --frozen ruff check .`
- ✅ El código Python pasa la comprobación de tipos — `uv run --frozen pyright`
- ✅ La web pasa el lint — `npm run lint`
- ✅ La web pasa la comprobación de tipos — `npm run typecheck`
- ✅ Los tests de la web sin navegador pasan — `npm run test`
- ✅ La web se construye — `npm run build`
- ✅ Los tests de navegador de humo pasan — `npm run test:e2e`
- 👁 Con un fichero de datos nuevo (`MIS_LECTURAS_DATOS`), tras `npm run build` y `uv run
  mis-lecturas`, Pedro abre `http://127.0.0.1:8000`: ve «Aún no hay libros», el recuento a 0 y el
  título «Mis lecturas · AAAA», con AAAA el año en curso de la máquina.
- 👁 Añade dos libros, marca uno como leído y ve un pendiente, un leído con la fecha de hoy y el
  recuento a 1.
- 👁 Para y vuelve a arrancar el servicio: los dos libros, el estado y la fecha siguen igual. Devuelve
  el leído a pendiente y el recuento baja a 0.
- 👁 Repite un paso solo con el teclado: llega a todo, el foco se ve siempre y el texto se lee bien.

## Decisiones de Pedro

Respuestas de Pedro a los informes de revisión de la especificación.

### V1-R-01, respuesta de Pedro

2026-12-21. Sobre `docs/specs/hito-1.tareas.yaml` § T-01. Elige la opción b) Dejarlo, pero que el PR anote lo que pasó, se deniegue o no

### V1-R-12, respuesta de Pedro

2026-12-21. Sobre `docs/specs/hito-1.tareas.yaml` § T-01. Elige la opción b) Sí, pero el PR anota el resultado, sea cual sea (la opción b de V1-R-01)

### V1-R-17, respuesta de Pedro

2026-12-21. Sobre `docs/specs/hito-1.tareas.yaml` § T-01. Elige la opción b) Reescribirlo para que el PR anote lo que pasó de verdad (se denegó o no) en lugar de exigir que se denegara

### V1-R-05, respuesta de Pedro

2026-12-21. Sobre `docs/specs/hito-1.tareas.yaml` § T-01. Elige la opción a) Dejar T-01 sin marcar como crítica

### V1-R-20, respuesta de Pedro

2026-12-21. Sobre `docs/specs/hito-1.tareas.yaml` § T-01. Elige la opción b) Dejar T-01 sin marcar

### V1-R-25, respuesta de Pedro

2026-12-21. Sobre `docs/specs/hito-1.md` § Estados de la página. Su respuesta: aplica la propuesta del solucionador (el mensaje de error siempre debajo del recuento).

### V1-R-10, revocación de Pedro

2026-12-21. Sobre `docs/specs/hito-1.md` § Página principal. Revoca la decisión del solucionador (estaba «resuelto»): el campo de GET /api/resumen pasa a llamarse total, también en diseno.md §API.

## Anexo

<!--
Aquí no se escribe: cada tarea deja su entrada en su propio fichero,
`hito-1/anexo/T-XX.md`, con la plantilla anexo-tarea.md, en el PR de la tarea.
-->
