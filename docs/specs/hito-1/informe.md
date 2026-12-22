# Informe del hito 1

<!-- Lo genera `menairos informe 1`. Marca tus veredictos aquí mismo (6.2); `menairos cierre --aprobar` los lee. -->

Cambia `Versión: pendiente` por la versión que se publica (`X.Y.Z`): la etiqueta y la Release serán `vX.Y.Z`.

Versión: 0.1.0

## Decisiones marcadas

33 decisiones en el hito (0 de Pedro, 33 del agente); 2 marcadas, difíciles de revertir o de impacto alto o señaladas por el revisor (2).

Cambia cada `Veredicto: pendiente` por `aceptada`, `corregir` o `elevar-a-adr`.

### T-02-D11

- Tarea: T-02 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** Los títulos se quedan en seminegrita (`font-weight: 600`).
>
> **Motivo:** El criterio pide que `<b>hola</b>` se vea como texto, con sus caracteres y sin interpretarse como HTML; el peso de la fuente es de aspecto y se aplica igual a todos los títulos, no a lo que escribe quien añade el libro.
>
> **Alternativas:**
> - Peso normal en los títulos, para que no haya duda al leer «sin negrita» al pie de la letra.

Veredicto: aceptada

### T-03-D5

- Tarea: T-03 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** «Se añade un libro» (el 201) quita el mensaje de un cambio no guardado en Cargando, Vacía, Con datos y Con error; un alta que falla (422 u otro fallo) no lo quita. En Guardando se ignora: el cambio, al resolverse, ya pide los datos, y para entonces el libro está guardado.
>
> **Motivo:** T-02-D3: el mensaje sigue «hasta la siguiente acción del lector». Un libro añadido es esa acción; un alta que falla no cambia nada de lo que la página enseña. La celda de Guardando de la especificación dice «pide los datos cuando se resuelva el cambio; sigue en Guardando», que es lo que el reductor ya hace.
>
> **Alternativas:**
> - Quitar el mensaje al pulsar «Añadir», haya o no 201: la página no sabría de pulsaciones que no son libros.
> - En Guardando guardar un «hay que recargar»: la recarga tras el cambio ya existe.

Veredicto: aceptada

## Validación funcional

El agente ha ejecutado cada ✅: `[x]` es que su orden pasó. Las 👁 son tuyas: marca `[x]` lo que funciona (con un matiz, añade `nota: …` detrás), o cambia `[ ]` por `[!]` y añade `fallo: …` con lo que has visto.

En el PR de cierre de Actions, marca cada ✅ por su id en tu «Request changes»: `V2: al siguiente hito` para una que falla, y `V3: relanzar`, `V3: pasa` o `V3: falla` para una no-ejecutada.

- [x] ✅ Los tests del servicio y de la API pasan — `uv run --frozen pytest`
  Comprobación `V1`: pasa <!-- menairos:comprobacion id=V1 resultado=pasa -->
- [x] ✅ El código Python pasa el lint — `uv run --frozen ruff check .`
  Comprobación `V2`: pasa <!-- menairos:comprobacion id=V2 resultado=pasa -->
- [x] ✅ El código Python pasa la comprobación de tipos — `uv run --frozen pyright`
  Comprobación `V3`: pasa <!-- menairos:comprobacion id=V3 resultado=pasa -->
- [x] ✅ La web pasa el lint — `npm run lint`
  Comprobación `V4`: pasa <!-- menairos:comprobacion id=V4 resultado=pasa -->
- [x] ✅ La web pasa la comprobación de tipos — `npm run typecheck`
  Comprobación `V5`: pasa <!-- menairos:comprobacion id=V5 resultado=pasa -->
- [x] ✅ Los tests de la web sin navegador pasan — `npm run test`
  Comprobación `V6`: pasa <!-- menairos:comprobacion id=V6 resultado=pasa -->
- [x] ✅ La web se construye — `npm run build`
  Comprobación `V7`: pasa <!-- menairos:comprobacion id=V7 resultado=pasa -->
- [x] ✅ Los tests de navegador de humo pasan — `npm run test:e2e`
  Comprobación `V8`: pasa <!-- menairos:comprobacion id=V8 resultado=pasa -->
- [x] 👁 Con un fichero de datos nuevo (`MIS_LECTURAS_DATOS`), tras `npm run build` y `uv run mis-lecturas`, Pedro abre `http://127.0.0.1:8000`: ve «Aún no hay libros», el recuento a 0 y el título «Mis lecturas · AAAA», con AAAA el año en curso de la máquina.
- [x] 👁 Añade dos libros, marca uno como leído y ve un pendiente, un leído con la fecha de hoy y el recuento a 1.
- [x] 👁 Para y vuelve a arrancar el servicio: los dos libros, el estado y la fecha siguen igual. Devuelve el leído a pendiente y el recuento baja a 0.
- [x] 👁 Repite un paso solo con el teclado: llega a todo, el foco se ve siempre y el texto se lee bien.

## Capturas

Las hacen los tests de navegador al cerrar el hito, con datos de prueba (`menairos informe N --capturas`). Están en `capturas/`, junto a este informe.

![anadido](capturas/anadido.png)

![marcado](capturas/marcado.png)

![principal](capturas/principal.png)

## Métricas

4 tareas; 4 con PR, de ellos 4 fusionados. PR descartados por su autor o su rama: 0.

| Tarea | PR | Estado | Abierto → fusionado | Plan aprobado | N3 | Rondas | Ajustes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-01 | [#9](https://github.com/pdromer0/menairos-demo-h2/pull/9) | fusionado | 12:09:12 | 2026-12-21T19:05:39Z | sin dato | 0 | sí |
| T-02 | [#11](https://github.com/pdromer0/menairos-demo-h2/pull/11) | fusionado | 0:18:42 | 2026-12-22T07:31:55Z | 26 s | 0 | sí |
| T-03 | [#12](https://github.com/pdromer0/menairos-demo-h2/pull/12) | fusionado | 2:48:01 | 2026-12-22T08:06:52Z | 26 s | 0 | no |
| T-04 | [#14](https://github.com/pdromer0/menairos-demo-h2/pull/14) | fusionado | 1:26:04 | 2026-12-22T11:10:12Z | sin dato | 0 | sí |

## Métricas de la especificación

Salen del Resumen de `docs/specs/revision-hito-1.md`. El tiempo de Pedro se mide con marcas de hora y es una cota superior; se corrige en ese informe. Sin un informe de formato 2, todo sale como «sin dato».

- **Tiempo de Pedro:** 25 min (medido: cota superior)
- **Vueltas:** 5
- **Pasadas:** 1
- **Hallazgos:** 28 (ya-cubierto 1, refuerza 2, contradiccion-interna 7, jurisprudencia 1, mejora 8, alcance-coste-autonomia 5, no-converge 4)
- **Hallazgos que le llegaron a Pedro:** 6
- **Revocado por Pedro:** 1 de 19 (5 %)

## Consumo y guardarraíles

14 sesiones con métricas (14 de las tareas); duración 1:21:23 y 782 turnos, sin dato en 0 y 0.

| Tarea | Papel | Intento | Ejecución | Duración | Turnos |
| --- | --- | --- | --- | --- | --- |
| T-01 | implementar | 1 | 50875461982 | 0:13:50 | 180 |
| T-01 | revisar | 1 | 50878646021 | 0:02:49 | 11 |
| T-01 | corregir | 1 | 50879473248 | 0:03:08 | 41 |
| T-01 | revisar | 1 | 50880525132 | 0:03:07 | 13 |
| T-02 | implementar | 1 | 51000140139 | 0:14:27 | 133 |
| T-02 | revisar | 1 | 51003046830 | 0:02:50 | 11 |
| T-02 | corregir | 1 | 51003823085 | 0:06:41 | 71 |
| T-02 | revisar | 1 | 51005353361 | 0:02:53 | 11 |
| T-03 | implementar | 1 | 51006193945 | 0:12:15 | 139 |
| T-03 | revisar | 1 | 51008931980 | 0:02:41 | 11 |
| T-04 | implementar | 1 | 51041490436 | 0:09:22 | 107 |
| T-04 | revisar | 1 | 51043994609 | 0:02:00 | 10 |
| T-04 | corregir | 1 | 51058607043 | 0:02:44 | 30 |
| T-04 | revisar | 1 | 51059662043 | 0:02:30 | 14 |

**Tokens por modelo**

| Modelo | Entrada | Salida | Caché leída | Caché creada |
| --- | --- | --- | --- | --- |
| `claude-opus-5-5` | 266 | 114044 | 4073362 | 679996 |
| `claude-sonnet-5-5` | 1026 | 357122 | 48364176 | 1021109 |

**Disparos de las sesiones**

Ninguno.

**Denegaciones**

`Bash` 77, `Read` 2, `Write` 1

**Órdenes denegadas, por programa**

`cd` (10) · `otro` (9) · `menairos` (8) · `cat` (7) · `ls` (5) · `date` (4) · `rm` (4) · `find` (3) · `mkdir` (3) · `npx` (3) · `sed` (3) · `grep` (2) · `n3.sh` (2) · `python3` (2) · `test` (2) · `awk` (1) · `biome` (1) · `curl` (1) · `echo` (1) · `git` (1) · `mv` (1) · `n1.sh` (1) · `node` (1) · `npm` (1) · `uv` (1)

**Avisos de las sesiones**

2 en total: `n3-sin-dato` 2.

- T-01 · corregir · intento 1: `n3-sin-dato`
- T-04 · corregir · intento 1: `n3-sin-dato`

**Presupuesto del día**

Ningún aviso.

**Hito**

Sin disparo: 14 sesiones de las tareas.

## Desviaciones y pendientes

Ninguna.

## Disparadores del método

Estado de cada módulo en `menairos.toml` y su disparador escrito. Los disparadores se evalúan a mano.

| Módulo | Estado | Disparador | Evaluación |
| --- | --- | --- | --- |
| revisor_plan | activo | sin disparador definido | a mano |
| mutante | inactivo | más de 2 versiones incorrectas por tarea, o el árbol se ensucia (5.7) | a mano |
| orquestador | sin efecto | sin disparador definido | a mano |
| auto_merge | sin efecto | sin disparador definido | a mano |

## Ajustes propuestos

Los propone un script sin modelo. Acepta o rechaza cada uno en tu «Request changes» del PR de cierre (`A1: acepto`, `A2: rechazo`): el que no cites queda rechazado, y los aceptados se escriben en `menairos.toml`.

Ninguno.

## Lecciones del método

Cambia «Ninguna.» por una lista, con un elemento `- …` por lección sobre Menairos: `menairos cierre --aprobar` abre un issue por cada una en el repo de Menairos.

- /preparar-entorno (paso 3.3) pide instalar la App y poner los secretos antes de que exista el repo, y con un repo nuevo es imposible; el orden que funciona es entorno github, el 422 del ruleset, la App y los secretos, y repetir.
- menairos entorno repo deja «navegadores» en manual para siempre: busca la marca DEPENDENCIES_VALIDATED, que esta versión de Playwright no escribe ni con install --force, mientras la orden que propone (install-deps --dry-run) dice que todo está instalado.
- El informe de cierre da «Rondas 0» en todas las tareas aunque hubo sesiones de corrección en T-01, T-02 y T-04.
- El informe de cierre no recoge las intervenciones de Pedro fuera de las 👁 (PR propios, cerrar y reabrir un PR, un commit vacío, lanzar el repaso a mano): salió «Desviaciones y pendientes: Ninguna» con tres.
