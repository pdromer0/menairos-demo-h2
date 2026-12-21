# menairos-demo-h2 — diseño

> **Estado:** borrador (2026-12-21). Lo escribe `/crear-spec` (fases 4 a 6); los encabezados son
> fijos.

## Arquitectura

Tres piezas en la máquina del lector, todas en local:

```text
Navegador ──HTTP (mismo origen, 127.0.0.1)──▶ Servicio ──▶ Almacén (fichero SQLite)
  (web)                                      (API + web construida)
```

- **Web:** la página que ve el lector. Es estática: se construye una vez y no tiene servidor propio.
- **Servicio:** un único proceso local que sirve la web construida y la API bajo `/api`, en el mismo
  origen, así que no hace falta CORS. Es el único que lee y escribe los datos.
- **Almacén:** un fichero SQLite en la máquina del lector, fuera de git.

El lector arranca el servicio y abre su dirección en el navegador. Parar y volver a arrancar el
servicio no cambia nada de lo guardado.

## Componentes

### Web

- Muestra los casos de uso CU-01 a CU-04 de `producto.md` en una sola página principal, con el
  `<title>` «Mis lecturas».
- Solo habla con la API de abajo y nunca guarda datos por su cuenta: lo que enseña es siempre lo que
  devuelve la API.
- Pinta los títulos y los autores como texto, nunca como HTML.
- Depende de la API.

### API

Contrato único entre la web y el servicio. Los criterios de las tareas lo citan por su ruta, sin
repetirlo con otras palabras.

**Un libro**, en las respuestas: `{"id": entero, "titulo": texto, "autor": texto, "fecha_lectura":
"AAAA-MM-DD" o null}`. Un libro está leído si y solo si `fecha_lectura` no es null.

**Errores:** cuerpo `{"error": texto para el lector}`, en español, con el código que diga cada ruta.

| Ruta y método | Recibe | Devuelve | Errores |
| --- | --- | --- | --- |
| `GET /api/libros` | Nada | 200 con `{"pendientes": [libro…], "leidos": [libro…]}`: los pendientes en el orden en que se añadieron y los leídos de la fecha de lectura más reciente a la más antigua (a igual fecha, el último marcado primero) | Ninguno propio |
| `POST /api/libros` | `{"titulo": texto, "autor": texto}` | 201 con el libro nuevo, pendiente. Guarda el título y el autor sin los espacios del principio y del final. Cada alta válida crea un libro nuevo, con un `id` que no tiene ningún otro libro, aunque el título y el autor coincidan con los de otro | 422 si falta un campo, no es texto, queda vacío tras quitar los espacios o pasa de 200 caracteres; el mensaje dice qué campo falla |
| `POST /api/libros/{id}/leido` | Nada | 200 con el libro, leído con la fecha de hoy de la máquina. Si ya estaba leído, 200 sin cambiar nada (conserva su fecha) | 404 si el libro no existe |
| `DELETE /api/libros/{id}/leido` | Nada | 200 con el libro, pendiente y sin fecha. Si ya estaba pendiente, 200 sin cambiar nada | 404 si el libro no existe |
| `GET /api/resumen` | Nada | 200 con `{"anio": AAAA, "total": entero}`: el año en curso de la máquina y cuántos libros tienen su fecha de lectura en ese año | Ninguno propio |

**Quién puede llamarla:** cualquier proceso de la propia máquina, sin autenticación, porque el
servicio solo escucha en `127.0.0.1` y nunca en otra interfaz.

**Invariantes:**

- La API valida todo lo que recibe; la validación de la web no cuenta.
- «Hoy» y «el año en curso» salen siempre de la fecha local de la máquina del servicio.
- Una petición que falla no cambia nada de lo guardado.

Estados de un libro en la API (los mismos de `producto.md`):

| Estado | `POST …/leido` | `DELETE …/leido` |
| --- | --- | --- |
| Pendiente | Guarda la fecha de hoy; pasa a Leído | No cambia nada; sigue en Pendiente |
| Leído | No cambia nada; sigue en Leído con su fecha | Borra la fecha; pasa a Pendiente |

### Aspecto

- Tema claro, de fondo blanco y texto casi negro, con un único color de acento para los botones y los
  enlaces.
- La tipografía del sistema, sin fuentes descargadas.
- Tono cercano y breve, en español y de tú («Añade tu primer libro»).
- Accesibilidad mínima: contraste de al menos 4.5:1 en el texto, cada campo con su etiqueta visible,
  todo se puede usar solo con el teclado y el foco se ve.

### Servicio

- Arranca con una sola orden y escucha solo en `127.0.0.1`, en un puerto fijo y configurable.
- Sirve la web construida en `/` y la API en `/api`.
- Si falta el fichero de datos, lo crea vacío al arrancar; si existe, lo usa tal cual.
- Depende del almacén.

## Datos

- **Dónde:** un único fichero SQLite en la máquina del lector. Su ruta se puede cambiar con una
  variable de entorno, y por defecto está en una carpeta que git ignora.
- **Qué:** por libro, su identificador, título, autor, fecha de lectura (o nada si está pendiente),
  el momento en que se añadió, que da el orden de los pendientes, y el momento en que se marcó como
  leído, que desempata los leídos con la misma fecha.
- **Formato:** las fechas, en `AAAA-MM-DD`; los textos, en UTF-8.
- **Sin datos personales:** solo lo que escribe el propio lector. Los tests usan siempre un fichero
  propio y temporal, nunca el del lector.

## Stack

Decisión en [ADR 0001](decisiones/0001-stack-mis-lecturas.md).

- **Back:** Python 3.14 con uv (plantilla `python-uv`) y FastAPI con Uvicorn. El acceso a SQLite usa
  `sqlite3`, que viene con Python.
- **Front:** TypeScript con Node 26 y npm (plantilla `typescript-node`): Vite, Vitest, Biome y
  Playwright de la plantilla, con React 19 y React Router 8 en modo SPA, el framework que recomienda la
  plantilla.
- **Plantillas:** `base`, `python-uv` y `typescript-node`.

### Dependencias que se instalan en el hito 0

La sesión automática no instala dependencias nuevas, así que todas las del producto entran antes del
hito 1, en un PR de Pedro después de `/preparar-entorno`. Así las tareas del hito 1 son todas
automáticas y no añaden ninguna dependencia.

Las versiones son las más nuevas, sin contar las previas, que el 2026-12-21 a las 15:32 UTC llevaban
al menos 7 días publicadas (antes del 2026-12-14T15:32Z). Se consultaron ese día en el registro de npm
y en la API JSON de PyPI, y se fijan exactas:

| Stack | Grupo | Paquete | Versión | Publicada |
| --- | --- | --- | --- | --- |
| Python | dependencias | `fastapi` | 0.168.0 | 2026-12-11 |
| Python | dependencias | `uvicorn` | 0.57.0 | 2026-12-14 |
| Python | `dev` | `httpx` (el cliente de pruebas de FastAPI) | 0.29.0 | 2026-11-26 |
| npm | `dependencies` | `react` | 19.3.1 | 2026-10-14 |
| npm | `dependencies` | `react-dom` | 19.3.1 | 2026-10-14 |
| npm | `dependencies` | `react-router` | 8.5.4 | 2026-12-09 |
| npm | `dependencies` | `@react-router/node` | 8.5.4 | 2026-12-09 |
| npm | `devDependencies` | `@react-router/dev` | 8.5.4 | 2026-12-09 |
| npm | `devDependencies` | `@types/react` | 19.3.3 | 2026-11-25 |
| npm | `devDependencies` | `@types/react-dom` | 19.3.0 | 2026-09-09 |
| npm | `devDependencies` | `@testing-library/react` | 16.3.3 | 2026-08-27 |
| npm | `devDependencies` | `@testing-library/dom` | 10.4.2 | 2026-09-13 |
| npm | `devDependencies` | `jsdom` | 31.3.0 | 2026-12-13 |

- Son compatibles entre sí según sus `peerDependencies`: React Router 8.5.4 pide React ≥ 19.2.7;
  `@react-router/dev`, Vite 7 u 8 y TypeScript 5, 6 o 7. Todas admiten Node 26, y las de Python, 3.14.
- `@react-router/node` hace falta también en modo SPA: «your project still needs a dependency on
  `@react-router/node`» ([SPA](https://reactrouter.com/how-to/spa), consultado el 2026-12-21).
- Las de Python se añaden con uv, y las de npm con `npm install --save-exact`.

El mismo PR deja la web lista para el framework, sin ninguna pantalla del producto:

- Modo SPA con `ssr: false` en la configuración de React Router; la construcción deja la web estática
  con su `index.html`.
- Los cinco scripts de `package.json` (`lint`, `typecheck`, `test`, `build` y `test:e2e`) siguen
  existiendo y pasan en verde, y `npm run preview` sirve lo construido para los tests de navegador.
- Los tests de la web sin navegador pueden montar componentes de React sobre `jsdom`.

## Entornos

- **Desarrollo y uso:** la máquina del lector (WSL2 con Linux). Se construye la web y se arranca el
  servicio, que la sirve en `http://127.0.0.1:PUERTO`.
- **Integración:** GitHub Actions, en el repo público `pdromer0/menairos-demo-h2`, con el modo
  automático de Menairos. La N3 ejecuta los tests de los dos stacks: los del back con pytest contra la
  API, con un fichero de datos temporal, y los de la web con Vitest y Playwright.
- **Los tests de navegador de la plantilla corren contra la web construida sin servicio** (`vite
  preview`): sustituyen la API por respuestas fijas que cumplen el contrato de arriba. La prueba de punta
  a punta con el servicio real está en la validación funcional del hito.
- **Sin producción ni nube:** fuera de alcance (`producto.md`).

## Coste

- **Ejecución:** cero. Todo corre en local y no hay servicios de pago.
- **Construcción:** las sesiones de Menairos en Actions, con un tope de 20 al día
  (`guardarrailes.sesiones_dia`). Con el repo público, Actions no cobra minutos.
- **Mantenimiento:** actualizar las dependencias de los dos stacks de vez en cuando.

## Riesgos

| Riesgo | Probabilidad | Impacto | Qué se hace |
| --- | --- | --- | --- |
| La sesión automática no puede instalar dependencias nuevas, ni de uv ni de npm | Segura | Medio: una tarea que las necesitara no podría ir en automático | Se instalan todas en el hito 0, en un PR de Pedro con la lista fijada de §Stack; el hito 1 no añade ninguna |
| Una tarea del hito 1 necesita una dependencia que no está en la lista | Baja | Medio: esa sesión para | La sesión no la añade y lo dice; se añade en un PR de Pedro y la tarea sigue |
| Una versión publicada hace menos de 7 días trae un fallo o algo malicioso (FastAPI publicó la 0.168.4 el 2026-12-21) | Baja | Medio | Se fijan exactas las versiones de la lista de §Stack, todas con al menos 7 días |
| Los tests de navegador no prueban el servicio real, solo la web con respuestas fijas | Segura | Bajo: un desajuste del contrato se vería tarde | Los criterios de las dos tareas citan el mismo contrato; los tests del back lo comprueban contra la API real, y la validación funcional hace la prueba de punta a punta |
| Los tests que dependen de «hoy» o del año fallan al cambiar de día o de año, o por la zona horaria de Actions | Media | Bajo | Los tests fijan la fecha y no leen el reloj real |
| Otro proceso de la máquina llama a la API, porque no tiene autenticación | Baja | Bajo: solo hay títulos de libros | Solo escucha en `127.0.0.1`; aceptado en una demo local sin datos personales |
| Dos stacks alargan cada sesión y la N3 | Media | Bajo | Hito 1 de cuatro tareas como mucho; los tests de navegador, solo de humo |
