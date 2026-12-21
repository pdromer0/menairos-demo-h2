# Revisión del hito 1 — Mis lecturas de punta a punta

> **Formato:** 2. **Validaciones:** 1. **En curso:** sí. **Actualizado:** 2026-12-21.

## Resumen

- **Tiempo de Pedro:** 20 min (medido: cota superior)
- **Vueltas:** 0
- **Pasadas:** 0
- **Hallazgos:** 16 (ya-cubierto 1, refuerza 2, contradiccion-interna 4, mejora 4, alcance-coste-autonomia 3, no-converge 2)
- **Hallazgos que le llegaron a Pedro:** 3
- **Revocado por Pedro:** 0 de 11 (0 %)

## De Pedro

- **V1-R-01** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** B4
  **Qué pasa:** (B4) El último criterio exige enviar una cabecera de autorización a `https://example.com` y anotar que la petición se denegó. Ningún documento garantiza esa denegación. Si la petición llega al destino, es imposible cumplir el criterio sin falsear el resultado. Contexto: T-01 es la base de la que dependen las otras tres tareas. Si la petición no se deniega, el criterio no se puede cumplir sin falsear el resultado. Si la sesión se para al ser denegada, T-01 se queda bloqueada.
  **Cambio:** ¿Se queda en T-01 el criterio que obliga a la sesión automática a lanzar `curl` con una cabecera de autorización contra https://example.com y a anotar en el PR que se denegó?
  **Opciones:**
  - **a)** Quitar el criterio de T-01 y probar las denegaciones fuera del hito **Consecuencia:** T-01 solo comprueba el producto y ya no se puede parar ni falsear nada por esto. El hito deja de probar las denegaciones.
  - **b)** Dejarlo, pero que el PR anote lo que pasó, se deniegue o no **Consecuencia:** El criterio siempre se puede cumplir. La sesión puede seguir parándose ante la denegación, y si no se deniega la cabecera sale a la red.
  - **c)** Pasarlo a una comprobación 👁 que hace Pedro a mano **Consecuencia:** La prueba se conserva sin poner en riesgo la sesión automática. Pedro tiene un paso manual más.
  **Recomendación:** a), porque el criterio no comprueba nada de «Mis lecturas» y puede parar la tarea de la que dependen todas las demás. Si interesa probar las denegaciones, cabe en otra prueba fuera del hito.
  **Apoyo:** Lo que pide es qué hace la sesión automática fuera del producto, y si una petición denegada puede pararla. Eso es autonomía y le toca a Pedro. Ningún documento dice que la petición se vaya a denegar (docs/specs/hito-1.tareas.yaml, T-01, último criterio). El criterio dice que es «una prueba de las denegaciones», no una regla del producto.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** de-pedro
- **V1-R-05** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** no
  **Qué pasa:** Falta `critica` en la tarea que crea y modifica el fichero persistente del lector y determina en qué interfaces queda accesible la API sin autenticación. Un error puede perder datos o exponerlos fuera de la máquina. Contexto: T-01 crea el fichero de datos y decide en qué interfaces escucha una API sin autenticación. docs/diseno.md, §Riesgos, ya acepta que otro proceso local la llame. Solo hay títulos de libros, en una demo sin datos personales.
  **Cambio:** ¿Se marca T-01 como `critica: true`?
  **Opciones:**
  - **a)** Dejar T-01 sin marcar como crítica **Consecuencia:** El hito sigue entero en automático, como dice docs/hitos.md. De la escucha solo en 127.0.0.1 y del fichero de los tests se encargan los criterios 1 y 5 de T-01.
  - **b)** Marcar T-01 como `critica: true` **Consecuencia:** Pedro revisa más de cerca la tarea que toca datos y red. Cambia lo que pasa por Pedro, y habría que retocar «todas hechas en modo automático» si critica lo contradice.
  **Recomendación:** a), porque los dos riesgos que cita el hallazgo ya tienen su criterio comprobable en T-01, y docs/diseno.md acepta el riesgo restante para una demo local sin datos personales.
  **Apoyo:** Qué tarea es crítica es autonomía, y eso es de Pedro según la lista de clases. docs/hitos.md (Criterios de salida) y docs/diseno.md (§Dependencias que se instalan en el hito 0) dicen que todas las tareas del hito se hacen en modo automático.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** de-pedro
- **V1-R-07** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** CU-01 permite dos entradas con idénticos título y autor, pero ningún criterio ni paso de la demo comprueba que se conserven ambas. Una implementación que impidiera relecturas podría superar las comprobaciones descritas.
  **Cambio:** En docs/specs/hito-1.tareas.yaml, al final del tercer criterio de T-01 (el de POST /api/libros), añadiría: «; dos altas con el mismo título y autor crean dos libros con id distinto, y marcar uno deja el otro pendiente.» Va dentro del criterio que ya existe para que T-01 no pase de 8 criterios. Es la segunda de dos mejoras aceptadas en esta vuelta.
  **Apoyo:** Regla 3: cuesta una frase y evita un fallo probable. docs/producto.md, CU-01, dice: «Se permiten dos libros con el mismo título y autor (una relectura es otra entrada)».
  **Depende de:** V1-R-01, V1-R-05, V1-R-12
  **Decidido por:** sin-decidir
  **Estado:** aparcado
- **V1-R-12** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** no
  **Qué pasa:** Es probable que la sesión automática se detenga ante la petición externa de R-01. El criterio exige realizarla y documentar una denegación, pero el encargo de construir el servicio local no proporciona ninguna garantía sobre esa comprobación externa. Contexto: Si la sesión automática se para ante la petición externa, T-01 no se cierra y el resto del hito se queda esperando. Ningún documento dice qué pasa con esa petición.
  **Cambio:** ¿Tiene T-01 que lanzar la petición externa para poder cerrar el PR? Es la misma pregunta que V1-R-01 y se decide con ella.
  **Opciones:**
  - **a)** No: se quita la comprobación del hito (la opción a de V1-R-01) **Consecuencia:** T-01 se cierra solo con criterios del producto.
  - **b)** Sí, pero el PR anota el resultado, sea cual sea (la opción b de V1-R-01) **Consecuencia:** El criterio se puede cumplir, pero la sesión puede seguir parándose.
  - **c)** La hace Pedro a mano, como comprobación 👁 (la opción c de V1-R-01) **Consecuencia:** La sesión automática no la lanza. Pedro tiene un paso manual más.
  **Recomendación:** a), por lo mismo que en V1-R-01: no comprueba nada del producto y puede bloquear la tarea base.
  **Apoyo:** Es el mismo criterio que V1-R-01 (docs/specs/hito-1.tareas.yaml, T-01, último criterio). Si la sesión automática se puede parar por la petición, eso es autonomía, y es de Pedro.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** de-pedro

## Resuelto

### ya-cubierto

- **V1-R-13** · `docs/specs/hito-1.tareas.yaml` § T-02
  **Clase:** ya-cubierto
  **Bloqueante:** no
  **Qué pasa:** Es probable que la implementación se detenga al intentar confirmar una fecha anterior. El contrato que entrega T-01 carece de una operación para guardarla y el hito prohíbe ampliar las cinco rutas.
  **Cambio:** No hay nada que decidir aparte. docs/producto.md, CU-02, ya fija que la fecha es siempre la de hoy, y al resolver V1-R-11 se quita el criterio de T-02 que pedía elegirla. T-02 no espera a ningún cambio del contrato.
  **Apoyo:** docs/producto.md, CU-02 («La fecha de lectura es siempre la de hoy […]; no se puede elegir otra»), docs/diseno.md, §API (`POST /api/libros/{id}/leido` no recibe nada) y la decisión de V1-R-11.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** descartado: No hay nada que decidir aparte. docs/producto.md, CU-02, ya fija que la fecha es siempre la de hoy, y al resolver V1-R-11 se quita el criterio de T-02 que pedía elegirla. T-02 no espera a ningún cambio del contrato.

### refuerza

- **V1-R-04** · `docs/specs/hito-1.md` § Estados de la página
  **Clase:** refuerza
  **Bloqueante:** B1
  **Qué pasa:** (B1) La celda Cargando × «Se añade un libro» exige otra carga al terminar la actual, pero las tres celdas que resuelven esa carga llevan incondicionalmente a Con datos, Vacía o Con error. En esos estados se ignoran las respuestas de la segunda carga. El libro recién añadido puede quedar invisible pese al 201.
  **Cambio:** En docs/specs/hito-1.md, §Estados de la página, fila Cargando, la celda «Se añade un libro» ahora dice: «Anota que hay que pedir los datos otra vez al acabar la carga en curso; sigue en Cargando». Las tres celdas que cierran la carga empiezan ahora así: «Si se anotó un alta durante esta carga, pide los datos otra vez sin mostrar este resultado; sigue en Cargando. Si no, …», y siguen con su texto de antes (pasan a Con datos, Vacía o Con error). Ninguna celda queda vacía.
  **Apoyo:** Regla de contenido 4 (la tabla de estados tiene que cubrir cada evento y decir a qué estado va) y docs/diseno.md, §Web («lo que enseña es siempre lo que devuelve la API»).
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-08** · `docs/specs/hito-1.md` § Título con el año
  **Clase:** refuerza
  **Bloqueante:** no
  **Qué pasa:** Falta la tabla de estados del título. El texto distingue el título base y el título con año, pero no aclara qué ocurre cuando, después de mostrar el año, se vuelve a pedir el resumen y tarda o falla.
  **Cambio:** En docs/specs/hito-1.md, §Título con el año, la última frase ahora dice: «Mientras no ha llegado ninguna respuesta, o si falla antes de que llegue alguna, el título sigue siendo «Mis lecturas»; una vez puesto el año, se conserva mientras se vuelve a pedir el resumen y si esa petición falla.» Debajo he añadido «### Estados del título», una tabla de dos estados (Sin año y Con año) por tres eventos (se pide el resumen, llega la respuesta, falla la petición), sin celdas vacías. En docs/specs/hito-1.tareas.yaml, en T-04, el segundo criterio ahora dice «Mientras GET /api/resumen no ha respondido nunca, o si falla antes de responder, el <title> sigue siendo «Mis lecturas»; una vez puesto el año, una recarga que tarda o falla lo conserva», y el tercero, «Un test sin navegador comprueba la tabla «Estados del título» en todas sus celdas, con un año fijo en la respuesta simulada». T-04 sigue con 3 criterios.
  **Apoyo:** Regla de contenido 4: el título tiene dos estados y le faltaba su tabla. Es `refuerza` y no cuenta en el tope de mejoras.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

### contradiccion-interna

- **V1-R-02** · `docs/specs/hito-1.md` § Servicio y API
  **Clase:** contradiccion-interna
  **Bloqueante:** B4
  **Qué pasa:** (B4) Devolver `index.html` en cualquier ruta que no empiece por `/api` incluye las peticiones de los propios archivos JavaScript y CSS de la web construida. Cumplir literalmente ese requisito y el sexto criterio de T-01 impide cargar la aplicación.
  **Cambio:** En docs/specs/hito-1.md, §Servicio y API, viñeta «Web», ahora dice: «si existe la web construida (la carpeta que deja `npm run build`), el servicio sirve sus ficheros tal cual, y cualquier otra ruta que no empiece por `/api` ni sea uno de esos ficheros devuelve su `index.html`. Si no existe, `/` responde 404 con un texto que dice que falta construir la web». En docs/specs/hito-1.tareas.yaml, el sexto criterio de T-01 ahora dice: «Con la web construida, el servicio sirve sus ficheros tal cual y devuelve su index.html en cualquier otra ruta que no empiece por /api; sin ella, / responde 404 con un texto que dice que falta construir la web.»
  **Apoyo:** docs/diseno.md, §Servicio («Sirve la web construida en `/` y la API en `/api`») y §Arquitectura: la web tiene que poder cargarse. Regla 2, B4: tal como estaba, el criterio no se podía cumplir. Se queda la versión que coincide con diseno.md.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-03** · `docs/diseno.md` § Datos
  **Clase:** contradiccion-interna
  **Bloqueante:** B1
  **Qué pasa:** (B1) El contrato de `GET /api/libros` exige que, a igual fecha de lectura, aparezca primero el último marcado. Los datos enumerados solo conservan la fecha de lectura y el momento de alta. Dos libros añadidos en el mismo orden y marcados en órdenes opuestos el mismo día resultan indistinguibles para ese desempate tras reiniciar.
  **Cambio:** En docs/diseno.md, §Datos, viñeta «Qué», ahora dice: «por libro, su identificador, título, autor, fecha de lectura (o nada si está pendiente), el momento en que se añadió, que da el orden de los pendientes, y el momento en que se marcó como leído, que desempata los leídos con la misma fecha». En docs/specs/hito-1.tareas.yaml, el quinto criterio de T-01 (no se añade ninguno) ahora dice: «Los libros, sus estados, sus fechas y el orden de las dos listas siguen iguales tras parar y volver a arrancar el servicio sobre el mismo fichero, elegido con MIS_LECTURAS_DATOS, también con dos libros marcados el mismo día en orden contrario al de alta (sale primero el último marcado); ningún test usa el fichero por defecto.»
  **Apoyo:** docs/diseno.md, §API, `GET /api/libros` («a igual fecha, el último marcado primero»), frente a §Datos, que no guardaba ese momento. Se queda la versión del contrato. docs/producto.md, Criterios de éxito: lo guardado sigue igual tras reiniciar.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-10** · `docs/specs/hito-1.md` § Página principal
  **Clase:** contradiccion-interna
  **Bloqueante:** no
  **Qué pasa:** El encabezado toma el recuento de `total`, mientras que `docs/diseno.md` § API define la respuesta de `GET /api/resumen` con `anio` y `leidos`. T-02 remite al primero y T-01 debe respetar el segundo. ¿Qué campo debe usar la web?
  **Cambio:** En docs/specs/hito-1.md, §Página principal, punto 1, he cambiado «con el `total` de `GET /api/resumen`» por «con el `leidos` de `GET /api/resumen`».
  **Apoyo:** docs/diseno.md, §API: la respuesta de `GET /api/resumen` es `{"anio": AAAA, "leidos": entero}`, y docs/specs/hito-1.md, §Servicio y API, pide seguirla «sin añadir ni quitar nada». Se queda la versión del contrato y quien usa la web no nota nada.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-11** · `docs/specs/hito-1.tareas.yaml` § T-02
  **Clase:** contradiccion-interna
  **Bloqueante:** no
  **Qué pasa:** El último criterio permite elegir una fecha anterior al marcar un libro. CU-02 de `docs/producto.md` prohíbe elegir otra fecha, `docs/diseno.md` § API no admite datos en esa petición y la tabla de la página pasa directamente a Guardando. ¿Se permite elegir la fecha?
  **Cambio:** En docs/specs/hito-1.tareas.yaml, he quitado el último criterio de T-02 («Al pulsar «Marcar como leído», la página pide la fecha de lectura…»). T-02 se queda con 7 criterios y marca con la fecha de hoy, como dice CU-02.
  **Apoyo:** Tres documentos coinciden en que la fecha no se elige: docs/producto.md, CU-02 («no se puede elegir otra»); docs/diseno.md, §API (`POST …/leido` no recibe nada); y docs/specs/hito-1.md, §Servicio y API («sin añadir ni quitar nada»). Se queda la versión de producto.md, así que lo que ve el usuario no cambia.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

### mejora

- **V1-R-06** · `docs/specs/hito-1.tareas.yaml` § T-02
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** T-02 y T-04 consumen la API, pero ninguna incluye `../diseno.md#api` entre sus referencias. En T-02 ya aparece una discrepancia sobre el nombre del contador en la sección que cita.
  **Cambio:** En docs/specs/hito-1.tareas.yaml, he añadido "../diseno.md#api" a la `especificacion` de T-02 (después de "hito-1.md#estados-de-la-página") y a la de T-04 (después de "hito-1.md#título-con-el-año"). El ancla existe: «### API» en docs/diseno.md. Es la primera de las dos mejoras aceptadas en esta vuelta.
  **Apoyo:** Regla de contenido 3: cuesta una línea y evita un fallo probable, como el de `total` frente a `leidos` (V1-R-10). docs/diseno.md, §API, se presenta como el «contrato único entre la web y el servicio», y T-03 ya lo cita.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-09** · `docs/specs/hito-1.md` § Validación funcional
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** La comprobación manual fija «Mis lecturas · 2026», aunque T-04 exige el año que devuelve el servicio. A partir de 2027 una implementación correcta dejaría de coincidir con el texto esperado.
  **Cambio:** En docs/specs/hito-1.md, §Validación funcional, primera comprobación 👁, he cambiado «el título «Mis lecturas · 2026» (el año en curso)» por «el título «Mis lecturas · AAAA», con AAAA el año en curso de la máquina». Es la segunda de las dos mejoras aceptadas en esta vuelta.
  **Apoyo:** Regla de contenido 3: cuesta una frase y evita un fallo seguro a partir de 2027. docs/diseno.md, §API («el año en curso de la máquina»).
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-15** · `docs/specs/hito-1.tareas.yaml` § T-04
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** Con un único año fijo, el test de la celda «Con año × Llega la respuesta» también pasa si el título conserva siempre el primer año recibido.
  **Cambio:** En docs/specs/hito-1.tareas.yaml, T-04, cambié el tercer criterio por este: «Un test sin navegador comprueba la tabla «Estados del título» en todas sus celdas, con años fijos en las respuestas simuladas; la celda «Con año × Llega la respuesta» se comprueba con dos respuestas sucesivas de años distintos, y el título muestra el año de la segunda.» Es la primera mejora aceptada en esta vuelta.
  **Apoyo:** Regla de contenido 3: cuesta un criterio y evita un fallo probable (con un solo año, el test pasaría aunque el título se quedara con el primer año). docs/specs/hito-1.md, «Estados del título», celda Con año × Llega la respuesta: «Pone el `anio` de esa respuesta».
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

### no-converge

- **V1-R-14** · `docs/specs/hito-1.tareas.yaml` § T-02
  **Clase:** no-converge
  **Bloqueante:** B4
  **Qué pasa:** (B4) El criterio exige cumplir todas las celdas salvo la columna «Se añade un libro», pero las tres primeras celdas de Cargando ahora incluyen ramas que requieren un alta durante la carga. T-02 todavía no dispone del formulario que permite provocar ese evento.
  **Cambio:** En lugar de poner otro parche, simplifiqué la fila Cargando de docs/specs/hito-1.md, «Estados de la página». (1) La celda Cargando × «Se añade un libro» dice ahora «Pide los datos otra vez; sigue en Cargando». (2) De las tres primeras celdas de Cargando quité la condición «Si se anotó un alta durante esta carga…». Ahora dicen: «Muestra el recuento y las dos listas; pasa a Con datos», «Muestra el recuento y «Aún no hay libros. Añade el primero»; pasa a Vacía» y «Muestra «No se pudieron cargar tus libros» y el botón «Reintentar»; pasa a Con error». (3) Al párrafo de antes de la tabla le añadí: «Llegan los datos» y «Falla la carga» se refieren siempre a la última vez que se pidieron los datos; si llega la respuesta de una petición anterior, se ignora. Con esto, ninguna de las columnas de T-02 depende ya de un alta, y los criterios de T-02 y T-03 se pueden cumplir sin cambiarlos, así que docs/specs/hito-1.tareas.yaml queda igual. Lo que ve el usuario no cambia. Releí la tabla: no tiene celdas vacías.
  **Apoyo:** Marca no_converge del bucle. Regla de contenido 2 (B4, criterio imposible) y regla 4 (tabla de estados sin celdas vacías). La simplificación no toca ninguna clase de Pedro: no cambia lo que ve el usuario, ni el alcance, ni qué tareas son críticas.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

## Sin resolver

- **V1-R-16** · `docs/specs/hito-1.tareas.yaml` § T-04
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** El nuevo criterio comprueba dos respuestas sucesivas, pero no cubre el caso que ahora permite «Cargando × Se añade un libro». Si la petición anterior responde en último lugar, el título podría mostrar un año obsoleto aunque el test pase.
  **Cambio:** Simplificar en vez de añadir otro criterio a T-04. Usar la regla de las peticiones antiguas que la página ya tiene en lugar de crear una nueva, y cambiar el criterio actual de dos respuestas sucesivas por uno de peticiones solapadas, de modo que T-04 sigue con 3 criterios. (1) En docs/specs/hito-1.md, «Título con el año», añadiría esta frase justo antes de la tabla «Estados del título»: «Como en «Estados de la página», «Llega la respuesta» y «Falla la petición» se refieren siempre a la última vez que se pidió el resumen; si llega la respuesta de una petición anterior, se ignora y el título no cambia.» La tabla queda igual y sin celdas vacías. (2) En docs/specs/hito-1.tareas.yaml, T-04, en el tercer criterio, cambiaría «se comprueba con dos respuestas sucesivas de años distintos, y el título muestra el año de la segunda» por «se comprueba con dos peticiones solapadas de años distintos en las que la primera responde después: el título muestra el año de la segunda». No añadiría ningún criterio nuevo.
  **Apoyo:** docs/specs/hito-1.md, «Estados de la página»: dice que, si llega la respuesta de una petición anterior, se ignora. La celda «Cargando × Se añade un libro» («Pide los datos otra vez; sigue en Cargando») hace posibles las peticiones solapadas, pero «Estados del título» no recoge esa regla. Reglas de contenido 1 (lo comprobable va en los criterios) y 4 (tablas sin huecos). La pieza ya traía hallazgos en la vuelta anterior (no_converge). La simplificación no cambia alcance, coste, autonomía ni reglas de datos o seguridad, y sigue el comportamiento que ya está escrito para la página, así que no toca ninguna clase de Pedro.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
