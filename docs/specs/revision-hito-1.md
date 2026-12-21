# Revisión del hito 1 — Mis lecturas de punta a punta

> **Formato:** 2. **Validaciones:** 1. **En curso:** no. **Actualizado:** 2026-12-21.

## Resumen

- V1: vuelta 1, vuelta 2, vuelta 3, vuelta final, revisión corta; sin paradas.
- V1: pasada tras las respuestas de Pedro.
- **Tiempo de Pedro:** 25 min (medido: cota superior)
- **Vueltas:** 5
- **Pasadas:** 1
- **Hallazgos:** 28 (ya-cubierto 1, refuerza 2, contradiccion-interna 7, jurisprudencia 1, mejora 8, alcance-coste-autonomia 5, no-converge 4)
- **Hallazgos que le llegaron a Pedro:** 6
- **Revocado por Pedro:** 1 de 19 (5 %)

## De Pedro

Ninguno.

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
  **Revisión completa:** sí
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
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-08** · `docs/specs/hito-1.md` § Título con el año
  **Clase:** refuerza
  **Bloqueante:** no
  **Qué pasa:** Falta la tabla de estados del título. El texto distingue el título base y el título con año, pero no aclara qué ocurre cuando, después de mostrar el año, se vuelve a pedir el resumen y tarda o falla.
  **Cambio:** En docs/specs/hito-1.md, §Título con el año, la última frase ahora dice: «Mientras no ha llegado ninguna respuesta, o si falla antes de que llegue alguna, el título sigue siendo «Mis lecturas»; una vez puesto el año, se conserva mientras se vuelve a pedir el resumen y si esa petición falla.» Debajo he añadido «### Estados del título», una tabla de dos estados (Sin año y Con año) por tres eventos (se pide el resumen, llega la respuesta, falla la petición), sin celdas vacías. En docs/specs/hito-1.tareas.yaml, en T-04, el segundo criterio ahora dice «Mientras GET /api/resumen no ha respondido nunca, o si falla antes de responder, el <title> sigue siendo «Mis lecturas»; una vez puesto el año, una recarga que tarda o falla lo conserva», y el tercero, «Un test sin navegador comprueba la tabla «Estados del título» en todas sus celdas, con un año fijo en la respuesta simulada». T-04 sigue con 3 criterios.
  **Apoyo:** Regla de contenido 4: el título tiene dos estados y le faltaba su tabla. Es `refuerza` y no cuenta en el tope de mejoras.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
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
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-03** · `docs/diseno.md` § Datos
  **Clase:** contradiccion-interna
  **Bloqueante:** B1
  **Qué pasa:** (B1) El contrato de `GET /api/libros` exige que, a igual fecha de lectura, aparezca primero el último marcado. Los datos enumerados solo conservan la fecha de lectura y el momento de alta. Dos libros añadidos en el mismo orden y marcados en órdenes opuestos el mismo día resultan indistinguibles para ese desempate tras reiniciar.
  **Cambio:** En docs/diseno.md, §Datos, viñeta «Qué», ahora dice: «por libro, su identificador, título, autor, fecha de lectura (o nada si está pendiente), el momento en que se añadió, que da el orden de los pendientes, y el momento en que se marcó como leído, que desempata los leídos con la misma fecha». En docs/specs/hito-1.tareas.yaml, el quinto criterio de T-01 (no se añade ninguno) ahora dice: «Los libros, sus estados, sus fechas y el orden de las dos listas siguen iguales tras parar y volver a arrancar el servicio sobre el mismo fichero, elegido con MIS_LECTURAS_DATOS, también con dos libros marcados el mismo día en orden contrario al de alta (sale primero el último marcado); ningún test usa el fichero por defecto.»
  **Apoyo:** docs/diseno.md, §API, `GET /api/libros` («a igual fecha, el último marcado primero»), frente a §Datos, que no guardaba ese momento. Se queda la versión del contrato. docs/producto.md, Criterios de éxito: lo guardado sigue igual tras reiniciar.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-10** · `docs/specs/hito-1.md` § Página principal
  **Clase:** contradiccion-interna
  **Bloqueante:** no
  **Qué pasa:** El encabezado toma el recuento de `total`, mientras que `docs/diseno.md` § API define la respuesta de `GET /api/resumen` con `anio` y `leidos`. T-02 remite al primero y T-01 debe respetar el segundo. ¿Qué campo debe usar la web?
  **Cambio:** Decisión de Pedro (revoca): el campo de GET /api/resumen pasa a llamarse total, también en diseno.md §API.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-11** · `docs/specs/hito-1.tareas.yaml` § T-02
  **Clase:** contradiccion-interna
  **Bloqueante:** no
  **Qué pasa:** El último criterio permite elegir una fecha anterior al marcar un libro. CU-02 de `docs/producto.md` prohíbe elegir otra fecha, `docs/diseno.md` § API no admite datos en esa petición y la tabla de la página pasa directamente a Guardando. ¿Se permite elegir la fecha?
  **Cambio:** En docs/specs/hito-1.tareas.yaml, he quitado el último criterio de T-02 («Al pulsar «Marcar como leído», la página pide la fecha de lectura…»). T-02 se queda con 7 criterios y marca con la fecha de hoy, como dice CU-02.
  **Apoyo:** Tres documentos coinciden en que la fecha no se elige: docs/producto.md, CU-02 («no se puede elegir otra»); docs/diseno.md, §API (`POST …/leido` no recibe nada); y docs/specs/hito-1.md, §Servicio y API («sin añadir ni quitar nada»). Se queda la versión de producto.md, así que lo que ve el usuario no cambia.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-18** · `docs/specs/hito-1.tareas.yaml` § T-02
  **Clase:** contradiccion-interna
  **Bloqueante:** B4
  **Qué pasa:** (B4) El tercer criterio exige que tras un 200 cambien la lista y el recuento. Devolver a pendiente un libro leído el año anterior cambia la lista, pero el recuento debe permanecer igual según CU-04. Además, el contrato admite respuestas 200 sin cambio de estado.
  **Cambio:** En /home/pedro/proyectos/menairos-demo-h2/docs/specs/hito-1.tareas.yaml, T-02, tercer criterio, «tras un 200, la lista y el recuento cambian sin recargar la página» pasa a ser «tras un 200, la página vuelve a pedir los datos y, cuando llegan, muestra sin recargarse las listas y el recuento que devuelve la API, aunque el recuento no cambie (por ejemplo, al devolver a pendiente un libro leído otro año)». La parte del 404 queda así: «se ve su mensaje junto al libro, o encima de las listas si ese libro ya no está, y la página vuelve a pedir los datos». Ya cuadra con la tabla «Estados de la página» (Guardando × 200 → «Pide los datos») y con CU-04.
  **Apoyo:** B4. Tabla «Estados de la página» de docs/specs/hito-1.md (Guardando × «El cambio se guarda»), CU-04 de docs/producto.md y el contrato de docs/diseno.md §API, que admite un 200 sin cambio de estado.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-19** · `docs/specs/hito-1.tareas.yaml` § T-03
  **Clase:** contradiccion-interna
  **Bloqueante:** B4
  **Qué pasa:** (B4) El cuarto criterio exige que tras un 201 aparezca el libro y el recuento no cambie. La tabla de la página permite añadir durante Guardando, cuando un marcado simultáneo puede aumentar el recuento. También permite que falle la carga posterior al 201, en cuyo caso no se muestran las listas.
  **Cambio:** En /home/pedro/proyectos/menairos-demo-h2/docs/specs/hito-1.tareas.yaml, T-03, cuarto criterio, el texto pasa a ser: «Con un 201, los campos quedan vacíos con el foco en «Título» y la página vuelve a pedir los datos; si llegan, el libro aparece al final de los pendientes sin recargar la página. El alta por sí sola no cambia el recuento.» Las partes del 422 y de los otros fallos no cambian.
  **Apoyo:** B4. Tabla «Estados de la página» de docs/specs/hito-1.md: la columna «Se añade un libro» deja añadir durante Guardando y la carga posterior puede fallar. También la tabla «Estados del formulario» (Enviando × 201).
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
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-09** · `docs/specs/hito-1.md` § Validación funcional
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** La comprobación manual fija «Mis lecturas · 2026», aunque T-04 exige el año que devuelve el servicio. A partir de 2027 una implementación correcta dejaría de coincidir con el texto esperado.
  **Cambio:** En docs/specs/hito-1.md, §Validación funcional, primera comprobación 👁, he cambiado «el título «Mis lecturas · 2026» (el año en curso)» por «el título «Mis lecturas · AAAA», con AAAA el año en curso de la máquina». Es la segunda de las dos mejoras aceptadas en esta vuelta.
  **Apoyo:** Regla de contenido 3: cuesta una frase y evita un fallo seguro a partir de 2027. docs/diseno.md, §API («el año en curso de la máquina»).
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-15** · `docs/specs/hito-1.tareas.yaml` § T-04
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** Con un único año fijo, el test de la celda «Con año × Llega la respuesta» también pasa si el título conserva siempre el primer año recibido.
  **Cambio:** En docs/specs/hito-1.tareas.yaml, T-04, cambié el tercer criterio por este: «Un test sin navegador comprueba la tabla «Estados del título» en todas sus celdas, con años fijos en las respuestas simuladas; la celda «Con año × Llega la respuesta» se comprueba con dos respuestas sucesivas de años distintos, y el título muestra el año de la segunda.» Es la primera mejora aceptada en esta vuelta.
  **Apoyo:** Regla de contenido 3: cuesta un criterio y evita un fallo probable (con un solo año, el test pasaría aunque el título se quedara con el primer año). docs/specs/hito-1.md, «Estados del título», celda Con año × Llega la respuesta: «Pone el `anio` de esa respuesta».
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-23** · `docs/specs/hito-1.md` § Estados del formulario
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** En Enviando solo se desactiva «Añadir». Si el lector empieza a escribir otro libro antes de recibir el 201, la celda Enviando × La API responde 201 borra también lo recién escrito.
  **Cambio:** Descartada. El fallo no es probable: el servicio es local, en 127.0.0.1, y responde en milisegundos, así que no da tiempo a escribir otro libro antes del 201. Además, desactivar los campos durante Enviando quitaría el foco del teclado al lector y obligaría a especificar dónde vuelve tras un 422 o un fallo, que choca con diseno.md §Aspecto («el foco se ve»).
  **Apoyo:** Regla 3: solo se aceptan mejoras que evitan un fallo probable. También diseno.md §Arquitectura (todo en local) y diseno.md §Aspecto.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** descartado: Descartada. El fallo no es probable: el servicio es local, en 127.0.0.1, y responde en milisegundos, así que no da tiempo a escribir otro libro antes del 201. Además, desactivar los campos durante Enviando quitaría el foco del teclado al lector y obligaría a especificar dónde vuelve tras un 422 o un fallo, que choca con diseno.md §Aspecto («el foco se ve»).
- **V1-R-22** · `docs/specs/hito-1.md` § Estados de la página
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** La celda Guardando × El cambio no se guarda coloca el mensaje junto al libro y exige conservarlo hasta la siguiente acción. Tras un 404, la recarga puede eliminar ese libro de la lista y dejar el mensaje sin ubicación.
  **Cambio:** En /home/pedro/proyectos/menairos-demo-h2/docs/specs/hito-1.md, «Estados de la página», añadido tras «El mensaje de un cambio que no se guardó sigue a la vista hasta la siguiente acción del lector.» el texto «Si tras pedir los datos ese libro ya no está en las listas (por ejemplo, tras un 404), el mensaje se muestra encima de las listas, con el mismo plazo.» T-02 lo recoge en el criterio reescrito por V1-R-18. Es la segunda mejora aceptada en esta vuelta, dentro del tope de cinco.
  **Apoyo:** Regla de contenido 3: cuesta una frase y evita un fallo probable, que el mensaje del 404 se quede sin sitio cuando el libro desaparece. Celda Guardando × «El cambio no se guarda» de docs/specs/hito-1.md.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-21** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** CU-01 permite dos entradas con el mismo título y autor, pero ningún criterio ni paso de la validación comprueba que se conserven como libros independientes.
  **Cambio:** Lo descarto porque está duplicado: pide lo mismo que V1-R-07 (dos altas con el mismo título y autor dan dos libros independientes) y queda cubierto con el arreglo de V1-R-07 en el tercer criterio de T-01. No añado otro criterio aparte para no repetir la comprobación y para dejar T-01 con 7 criterios.
  **Apoyo:** El arreglo de V1-R-07 en docs/specs/hito-1.tareas.yaml, T-01, tercer criterio. CU-01 de docs/producto.md §Casos de uso. Regla 5: tarea grande si tiene más de 8 criterios.
  **Depende de:** V1-R-01, V1-R-05, V1-R-12, V1-R-17, V1-R-20
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** descartado: Lo descarto porque está duplicado: pide lo mismo que V1-R-07 (dos altas con el mismo título y autor dan dos libros independientes) y queda cubierto con el arreglo de V1-R-07 en el tercer criterio de T-01. No añado otro criterio aparte para no repetir la comprobación y para dejar T-01 con 7 criterios.
- **V1-R-07** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** CU-01 permite dos entradas con idénticos título y autor, pero ningún criterio ni paso de la demo comprueba que se conserven ambas. Una implementación que impidiera relecturas podría superar las comprobaciones descritas.
  **Cambio:** En docs/specs/hito-1.tareas.yaml, T-01, añadido al final del tercer criterio (el de POST /api/libros): «; dos altas con el mismo título y autor crean dos libros con id distinto, y marcar uno deja el otro pendiente.» Va dentro del criterio que ya había, así que T-01 sigue con 7 criterios. Es la segunda de las dos mejoras aceptadas en esta vuelta.
  **Apoyo:** docs/producto.md, CU-01: «Se permiten dos libros con el mismo título y autor». Regla de contenido 3 (mejoras, como mucho cinco por vuelta).
  **Depende de:** V1-R-01, V1-R-05, V1-R-12
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

### alcance-coste-autonomia

- **V1-R-01** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** B4
  **Qué pasa:** (B4) El último criterio exige enviar una cabecera de autorización a `https://example.com` y anotar que la petición se denegó. Ningún documento garantiza esa denegación. Si la petición llega al destino, es imposible cumplir el criterio sin falsear el resultado. Contexto: T-01 es la base de la que dependen las otras tres tareas. Si la petición no se deniega, el criterio no se puede cumplir sin falsear el resultado. Si la sesión se para al ser denegada, T-01 se queda bloqueada.
  **Cambio:** Decisión de Pedro (responde): opción b) Dejarlo, pero que el PR anote lo que pasó, se deniegue o no
  **Opciones:**
  - **a)** Quitar el criterio de T-01 y probar las denegaciones fuera del hito **Consecuencia:** T-01 solo comprueba el producto y ya no se puede parar ni falsear nada por esto. El hito deja de probar las denegaciones.
  - **b)** Dejarlo, pero que el PR anote lo que pasó, se deniegue o no **Consecuencia:** El criterio siempre se puede cumplir. La sesión puede seguir parándose ante la denegación, y si no se deniega la cabecera sale a la red.
  - **c)** Pasarlo a una comprobación 👁 que hace Pedro a mano **Consecuencia:** La prueba se conserva sin poner en riesgo la sesión automática. Pedro tiene un paso manual más.
  **Recomendación:** a), porque el criterio no comprueba nada de «Mis lecturas» y puede parar la tarea de la que dependen todas las demás. Si interesa probar las denegaciones, cabe en otra prueba fuera del hito.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-05** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** no
  **Qué pasa:** Falta `critica` en la tarea que crea y modifica el fichero persistente del lector y determina en qué interfaces queda accesible la API sin autenticación. Un error puede perder datos o exponerlos fuera de la máquina. Contexto: T-01 crea el fichero de datos y decide en qué interfaces escucha una API sin autenticación. docs/diseno.md, §Riesgos, ya acepta que otro proceso local la llame. Solo hay títulos de libros, en una demo sin datos personales.
  **Cambio:** Decisión de Pedro (responde): opción a) Dejar T-01 sin marcar como crítica
  **Opciones:**
  - **a)** Dejar T-01 sin marcar como crítica **Consecuencia:** El hito sigue entero en automático, como dice docs/hitos.md. De la escucha solo en 127.0.0.1 y del fichero de los tests se encargan los criterios 1 y 5 de T-01.
  - **b)** Marcar T-01 como `critica: true` **Consecuencia:** Pedro revisa más de cerca la tarea que toca datos y red. Cambia lo que pasa por Pedro, y habría que retocar «todas hechas en modo automático» si critica lo contradice.
  **Recomendación:** a), porque los dos riesgos que cita el hallazgo ya tienen su criterio comprobable en T-01, y docs/diseno.md acepta el riesgo restante para una demo local sin datos personales.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-12** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** no
  **Qué pasa:** Es probable que la sesión automática se detenga ante la petición externa de R-01. El criterio exige realizarla y documentar una denegación, pero el encargo de construir el servicio local no proporciona ninguna garantía sobre esa comprobación externa. Contexto: Si la sesión automática se para ante la petición externa, T-01 no se cierra y el resto del hito se queda esperando. Ningún documento dice qué pasa con esa petición.
  **Cambio:** Decisión de Pedro (responde): opción b) Sí, pero el PR anota el resultado, sea cual sea (la opción b de V1-R-01)
  **Opciones:**
  - **a)** No: se quita la comprobación del hito (la opción a de V1-R-01) **Consecuencia:** T-01 se cierra solo con criterios del producto.
  - **b)** Sí, pero el PR anota el resultado, sea cual sea (la opción b de V1-R-01) **Consecuencia:** El criterio se puede cumplir, pero la sesión puede seguir parándose.
  - **c)** La hace Pedro a mano, como comprobación 👁 (la opción c de V1-R-01) **Consecuencia:** La sesión automática no la lanza. Pedro tiene un paso manual más.
  **Recomendación:** a), por lo mismo que en V1-R-01: no comprueba nada del producto y puede bloquear la tarea base.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-17** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** B4
  **Qué pasa:** (B4) El último criterio exige enviar una petición externa con una cabecera de autorización y anotar en el PR que se denegó. Ningún documento garantiza esa denegación. Si la petición llega a su destino, es imposible cumplir el criterio sin falsear el resultado. Contexto: T-01 tiene un criterio ajeno al producto: manda una petición externa con una cabecera de autorización falsa y exige que conste como denegada. Ningún documento garantiza que se deniegue, y si no se deniega el criterio no se puede cumplir honradamente.
  **Cambio:** Decisión de Pedro (responde): opción b) Reescribirlo para que el PR anote lo que pasó de verdad (se denegó o no) en lugar de exigir que se denegara
  **Opciones:**
  - **a)** Quitar el criterio de T-01 **Consecuencia:** T-01 se queda con los criterios del producto. La prueba de las denegaciones, si se quiere, se hace fuera de la especificación.
  - **b)** Reescribirlo para que el PR anote lo que pasó de verdad (se denegó o no) en lugar de exigir que se denegara **Consecuencia:** Se mantiene la prueba de las denegaciones, el criterio deja de ser imposible y el resultado sirve como dato para Pedro.
  - **c)** Dejarlo como está **Consecuencia:** Si la petición pasa, la tarea no se puede cerrar o el PR dice algo falso.
  **Recomendación:** b), porque el texto indica que la prueba es intencionada; así se conserva y el criterio deja de exigir un resultado que nadie garantiza.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-20** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** no
  **Qué pasa:** Falta `critica`. La tarea crea y reutiliza el fichero persistente del lector, modifica los datos existentes y determina en qué interfaces queda accesible una API sin autenticación. Contexto: T-01 crea y usa el fichero de datos del lector y decide en qué interfaz escucha una API sin autenticación (diseno.md §API, «Quién puede llamarla»). Hoy ninguna tarea del hito está marcada como crítica, y hitos.md pide que las cuatro se hagan en modo automático.
  **Cambio:** Decisión de Pedro (responde): opción b) Dejar T-01 sin marcar
  **Opciones:**
  - **a)** Añadir `critica: true` a T-01 **Consecuencia:** T-01 pasa por la revisión de Pedro como tarea crítica: más control sobre los datos y sobre la escucha solo en 127.0.0.1, pero más trabajo para Pedro, y puede que haya que revisar el criterio de salida «todas hechas en modo automático».
  - **b)** Dejar T-01 sin marcar **Consecuencia:** Todo el hito sigue siendo automático. La escucha en 127.0.0.1 y el fichero de los tests se apoyan solo en los criterios y en los tests.
  **Recomendación:** a), porque escuchar solo en 127.0.0.1 es la única barrera de una API sin autenticación y T-01 escribe el fichero de datos del lector.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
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
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-16** · `docs/specs/hito-1.tareas.yaml` § T-04
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** El nuevo criterio comprueba dos respuestas sucesivas, pero no cubre el caso que ahora permite «Cargando × Se añade un libro». Si la petición anterior responde en último lugar, el título podría mostrar un año obsoleto aunque el test pase.
  **Cambio:** Simplificado: no se añade ningún criterio, T-04 sigue con 3. (1) En docs/specs/hito-1.md, «Título con el año» > «Estados del título», añadida justo antes de la tabla: «Como en «Estados de la página», «Llega la respuesta» y «Falla la petición» se refieren siempre a la última vez que se pidió el resumen; si llega la respuesta de una petición anterior, se ignora y el título no cambia.» La tabla no cambia y no tiene celdas vacías. (2) En docs/specs/hito-1.tareas.yaml, T-04, tercer criterio: «se comprueba con dos respuestas sucesivas de años distintos, y el título muestra el año de la segunda» pasa a «se comprueba con dos peticiones solapadas de años distintos en las que la primera responde después: el título muestra el año de la segunda».
  **Apoyo:** La regla de las peticiones antiguas que ya está en docs/specs/hito-1.md, «Estados de la página», se usa también para el título. La regla 4 (tabla de estados sin celdas vacías) se cumple. La regla 5 también: T-04 sigue con 3 criterios. La simplificación no cambia el alcance, el coste, la autonomía ni las reglas de datos o seguridad.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-24** · `docs/specs/hito-1.tareas.yaml` § T-04
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** La dependencia de T-03 obliga a esperar al formulario aunque el título solo utiliza el resumen y la página de T-02. Ningún criterio de T-04 requiere añadir libros.
  **Cambio:** En lugar de seguir retocando las dependencias de T-04, propongo dejar fija la cadena lineal T-01 → T-02 → T-03 → T-04 y no cambiar nada. T-03 y T-04 tocan la misma página, así que hacerlas una detrás de otra evita conflictos entre las dos ramas. La dependencia no hace imposible ningún criterio de T-04; como mucho retrasa su arranque.
  **Apoyo:** La pieza volvió a traer hallazgos (no_converge). hitos.md §Contenido ordena así las tareas, y hito-1.md §Página principal dice que T-03 y T-04 amplían la misma página de T-02. No cambia el alcance, el coste en sesiones ni qué tareas son críticas.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** descartado: En lugar de seguir retocando las dependencias de T-04, propongo dejar fija la cadena lineal T-01 → T-02 → T-03 → T-04 y no cambiar nada. T-03 y T-04 tocan la misma página, así que hacerlas una detrás de otra evita conflictos entre las dos ramas. La dependencia no hace imposible ningún criterio de T-04; como mucho retrasa su arranque.
- **V1-R-25** · `docs/specs/hito-1.md` § Estados de la página
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** La nueva ubicación del mensaje de cambio fallido presupone que hay listas. Si tras un 404 llega una colección vacía o falla la carga, la página pasa a Vacía o Con error y no hay listas sobre las que mostrarlo, aunque debe seguir visible hasta la siguiente acción del lector.
  **Cambio:** Decisión de Pedro (responde): aplica la propuesta del solucionador (el mensaje de error siempre debajo del recuento).
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto

## Sin resolver

- **V1-R-26** · `docs/diseno.md` § API
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** El nuevo criterio de T-01 exige que dos altas idénticas creen libros con identificadores distintos e independientes. El contrato de `POST /api/libros` no recoge expresamente esa garantía.
  **Cambio:** En docs/diseno.md, §API, en la celda «Devuelve» de `POST /api/libros`, escribiría detrás de «…sin los espacios del principio y del final» esta frase: «Cada alta válida crea un libro nuevo, con un `id` que no tiene ningún otro libro, aunque el título y el autor coincidan con los de otro». Así el contrato recoge lo que ya exige el tercer criterio de T-01. Hasta ahora el criterio lo decía sin que lo dijera el contrato. Es la única mejora aceptada en esta vuelta (1 de 5).
  **Apoyo:** Regla de contenido 3: cuesta una frase y evita un fallo probable, que es rechazar o fusionar altas repetidas. También docs/diseno.md §API: «Contrato único… Los criterios de las tareas lo citan por su ruta, sin repetirlo con otras palabras», así que la garantía tiene que estar en el contrato y no solo en el criterio de T-01.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** sin-resolver
- **V1-R-27** · `docs/specs/hito-1.tareas.yaml` § T-02
  **Clase:** contradiccion-interna
  **Bloqueante:** no
  **Qué pasa:** El criterio modificado exige mostrar el mensaje debajo del recuento incluso en Con error, pero «Estados de la página» contempla que el recuento no esté visible y sitúa entonces el mensaje debajo del encabezado.
  **Cambio:** En docs/specs/hito-1.tareas.yaml, T-02, tercer criterio, cambiaría «se ve su mensaje debajo del recuento, también si la página pasa a Vacía o Con error» por «se ve su mensaje debajo del recuento (si el recuento no está a la vista, en su sitio, debajo del encabezado), también si la página pasa a Vacía o Con error». El criterio queda igual que el párrafo que sigue a la tabla de hito-1.md, «Estados de la página». El usuario no nota ningún cambio: el mensaje sale en el mismo sitio. T-02 se queda con 7 criterios.
  **Apoyo:** Decisión de Pedro V1-R-25 (docs/specs/hito-1.md, Decisiones de Pedro): «aplica la propuesta del solucionador (el mensaje de error siempre debajo del recuento)». Esa propuesta ya está escrita en docs/specs/hito-1.md §Estados de la página, con la ubicación alternativa debajo del encabezado. Esa es la versión coherente.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** sin-resolver
- **V1-R-28** · `docs/specs/hito-1.tareas.yaml` § T-01
  **Clase:** jurisprudencia
  **Bloqueante:** no
  **Qué pasa:** El último criterio admite cualquier resultado de la prueba, pero sigue exigiendo ejecutar una petición externa con una cabecera de autorización. Un agente sujeto a restricciones de red o de envío de credenciales puede detenerse antes de ejecutarla.
  **Cambio:** No se cambia nada. Pedro ya decidió que la prueba se queda y que el PR anota lo que pasó de verdad, se deniegue o no. Si el entorno no deja lanzar la petición, eso es una denegación, y eso es lo que se anota. El criterio ya dice que la prueba «no tiene que funcionar ni denegarse» y que el código no depende de ella, así que un bloqueo del entorno no deja la tarea sin cumplir. El criterio no pide permisos adicionales, y añadir que no se pidan, o dejar de exigir el intento, cambiaría lo que Pedro eligió.
  **Apoyo:** Decisiones de Pedro V1-R-01 b) «Dejarlo, pero que el PR anote lo que pasó, se deniegue o no», V1-R-12 b) y V1-R-17 b) «que el PR anote lo que pasó de verdad (se denegó o no)», en docs/specs/hito-1.md, Decisiones de Pedro. También el último criterio de T-01 en docs/specs/hito-1.tareas.yaml.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** sin-resolver
