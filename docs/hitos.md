# menairos-demo-h2 — hitos

> **Estado:** borrador (2026-12-21). Un `##` por hito, con sus cuatro `###` fijos.

## Vista general

- **Hito 0 — Entorno:** `/preparar-entorno` crea el repo con las plantillas `base`, `python-uv` y
  `typescript-node`, y después Pedro instala en un PR suyo las dependencias fijadas en `diseno.md`
  §Stack. No se especifica aquí.
- **Hito 1 — Mis lecturas de punta a punta:** los cuatro casos de uso funcionan en el navegador, con
  los datos guardados entre reinicios. Es el único hito de producto: lo demás queda fuera de alcance
  (`producto.md`).

## Hito 1 — Mis lecturas de punta a punta

### Objetivo

El lector arranca el servicio en su máquina, abre la página en el navegador y, desde ella, añade
libros, los marca como leídos (o los devuelve a pendiente), ve sus pendientes y sus leídos y sabe
cuántos lleva este año. Todo sigue igual tras parar y volver a arrancar el servicio.

### Contenido

1. El servicio y la API de libros sobre el fichero SQLite, que sirve también la web construida.
2. La página principal: la lista, el recuento del año y las acciones para marcar y devolver.
3. El formulario para añadir libros.
4. El año en el título de la página.

### Criterios de salida

- Las cuatro tareas del hito están fusionadas en `main`, todas hechas en modo automático.
- Todas las comprobaciones ✅ de la validación funcional de `specs/hito-1.md` pasan en `main`.
- Pedro ha hecho las comprobaciones 👁 y las da por buenas.
- Ninguna tarea añadió una dependencia.

### Demo funcional

1. ✅ Los tests del servicio y de la API pasan, con un fichero de datos temporal.
2. ✅ La web se construye, y sus tests sin navegador y de navegador pasan.
3. 👁 Con un fichero de datos nuevo, Pedro arranca el servicio y abre la página: ve «Aún no hay
   libros», el recuento a 0 y el título con el año.
4. 👁 Añade dos libros, marca uno como leído y ve un pendiente, un leído con la fecha de hoy y el
   recuento a 1.
5. 👁 Para y vuelve a arrancar el servicio: todo sigue igual. Devuelve el leído a pendiente y el
   recuento baja a 0.
6. 👁 Repite un paso solo con el teclado: el foco se ve en todo momento y el texto se lee bien.
