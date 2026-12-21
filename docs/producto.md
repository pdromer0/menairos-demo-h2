# menairos-demo-h2 — producto

> **Estado:** borrador (2026-12-21). Lo escribe `/crear-spec` (fase 2); los encabezados son fijos.

## Visión

«Mis lecturas» es una mini-web local para llevar la lista de libros de una persona: apunta los
libros que quiere leer, marca los que ha leído con su fecha y ve cuántos lleva leídos este año, todo
en un único sitio de su máquina.

Es una demo de Menairos: pequeña a propósito, sin usuarios reales ni datos personales. Sirve para
probar el ciclo completo de especificación, tareas, PR y revisión con un producto de verdad, aunque
mínimo.

## Problema

Hoy los libros se apuntan en sitios distintos (notas sueltas, el móvil, la memoria), así que no hay
una lista única de pendientes y leídos, y saber cuántos se han leído este año obliga a contarlos a
mano entre esos sitios.

## Usuarios

- **Lector (Pedro):** el único usuario. Usa la web en el navegador de su propia máquina, sin cuenta
  ni login. Necesita apuntar un libro en segundos, marcarlo como leído cuando lo termina y ver de un
  vistazo la lista y el recuento del año.

## Casos de uso

- **CU-01 · Añadir un libro.** El lector escribe el título y el autor y lo añade. El libro aparece en
  la lista como pendiente. Los dos campos son obligatorios: si alguno queda vacío (o solo con
  espacios), no se añade y se le dice qué falta. Se permiten dos libros con el mismo título y autor
  (una relectura es otra entrada).
- **CU-02 · Marcar un libro como leído.** El lector marca un libro pendiente como leído. La fecha de
  lectura es siempre la de hoy, según la fecha de su máquina; no se puede elegir otra. El libro pasa a
  leídos con esa fecha. Si se equivocó, puede devolverlo a pendiente y su fecha de lectura se borra.
- **CU-03 · Ver la lista.** El lector ve todos sus libros separados en pendientes (en el orden en que
  los añadió) y leídos (del más reciente al más antiguo por fecha de lectura), cada uno con su título
  y autor y, si está leído, su fecha.
- **CU-04 · Ver cuántos lleva este año.** El lector ve el número de libros leídos cuya fecha de
  lectura cae en el año natural en curso, según la fecha de su máquina. Un libro devuelto a pendiente
  deja de contar.

Estados de un libro:

| Estado | Se marca como leído | Se devuelve a pendiente |
| --- | --- | --- |
| Pendiente | Se guarda como fecha de lectura la de hoy; pasa a Leído | No pasa nada; sigue en Pendiente |
| Leído | No pasa nada; sigue en Leído con su fecha | Se borra la fecha de lectura y deja de contar en el año; pasa a Pendiente |

## Alcance

Entra:

- Los cuatro casos de uso, en una web que se abre en el navegador de la propia máquina.
- Los datos se conservan entre reinicios de la aplicación y de la máquina.

Queda fuera, con su motivo:

- **Login, cuentas y varios usuarios:** hay un único usuario en su máquina.
- **Editar o borrar un libro:** no está entre los cuatro casos de uso y la demo se mantiene mínima.
- **Buscar libros en internet y portadas:** dependerían de servicios externos que la demo no necesita.
- **Despliegue en la nube:** la web es local.
- **Móvil:** se usa en el navegador de escritorio de la propia máquina.

## Restricciones

- **Plataforma:** solo local, en la máquina del lector y con un navegador de escritorio actual. Sin
  servicios externos en tiempo de ejecución.
- **Datos:** ningún dato personal más allá de los títulos, los autores y las fechas de lectura que
  escriba el propio lector.
- **Coste:** cero en ejecución. El coste de construirlo está en las sesiones de Menairos, con un tope
  de 20 al día.
- **Tamaño:** el hito 1 tiene como mucho cuatro tareas.

## Criterios de éxito

- Los cuatro casos de uso (CU-01 a CU-04) funcionan de punta a punta en el navegador: cada uno se
  completa sin errores desde la página principal.
- Los libros, sus estados y sus fechas de lectura siguen iguales después de parar y volver a arrancar
  la aplicación.
- El recuento del año coincide con el número de libros leídos cuya fecha de lectura cae en el año en
  curso, también tras devolver alguno a pendiente.
