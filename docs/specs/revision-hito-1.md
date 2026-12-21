# Revisión del hito 1 — Mis lecturas de punta a punta

> **Formato:** 2. **Validaciones:** 1. **En curso:** sí. **Actualizado:** 2026-12-21.

## Resumen

- **Tiempo de Pedro:** 20 min (medido: cota superior)
- **Vueltas:** 0
- **Pasadas:** 0
- **Hallazgos:** 13 (ya-cubierto 1, refuerza 2, contradiccion-interna 5, mejora 2, alcance-coste-autonomia 3)
- **Hallazgos que le llegaron a Pedro:** 3
- **Revocado por Pedro:** 0 de 1 (0 %)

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

## Sin resolver

- **V1-R-02** · `docs/specs/hito-1.md` § Servicio y API
  **Clase:** contradiccion-interna
  **Bloqueante:** B4
  **Qué pasa:** (B4) Devolver `index.html` en cualquier ruta que no empiece por `/api` incluye las peticiones de los propios archivos JavaScript y CSS de la web construida. Cumplir literalmente ese requisito y el sexto criterio de T-01 impide cargar la aplicación.
  **Cambio:** En docs/specs/hito-1.md, §Servicio y API, viñeta «Web», escribiría: «si existe la web construida (la carpeta que deja `npm run build`), el servicio sirve sus ficheros tal cual, y cualquier otra ruta que no empiece por `/api` ni sea uno de esos ficheros devuelve su `index.html`. Si no existe, …» (el resto, igual). En docs/specs/hito-1.tareas.yaml, T-01, sexto criterio: «Con la web construida, el servicio sirve sus ficheros tal cual y devuelve su index.html en cualquier otra ruta que no empiece por /api; sin ella, / responde 404 con un texto que dice que falta construir la web.»
  **Apoyo:** docs/diseno.md, §Servicio («Sirve la web construida en `/`») y §Arquitectura (el servicio sirve la web construida): leído al pie de la letra, el comodín de index.html dejaría la web sin sus ficheros. Se elige la única versión con la que la página carga. Lo que ve el usuario no cambia.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-03** · `docs/diseno.md` § Datos
  **Clase:** contradiccion-interna
  **Bloqueante:** B1
  **Qué pasa:** (B1) El contrato de `GET /api/libros` exige que, a igual fecha de lectura, aparezca primero el último marcado. Los datos enumerados solo conservan la fecha de lectura y el momento de alta. Dos libros añadidos en el mismo orden y marcados en órdenes opuestos el mismo día resultan indistinguibles para ese desempate tras reiniciar.
  **Cambio:** En docs/diseno.md, §Datos, viñeta «Qué», escribiría: «por libro, su identificador, título, autor, fecha de lectura (o nada si está pendiente), el momento en que se añadió, que da el orden de los pendientes, y el momento en que se marcó como leído, que desempata los leídos con la misma fecha». En docs/specs/hito-1.tareas.yaml, T-01, quinto criterio, sin añadir otro: «Los libros, sus estados, sus fechas y el orden de las dos listas siguen iguales tras parar y volver a arrancar el servicio sobre el mismo fichero, elegido con MIS_LECTURAS_DATOS, también con dos libros marcados el mismo día en orden contrario al de alta (sale primero el último marcado); ningún test usa el fichero por defecto.»
  **Apoyo:** docs/diseno.md, §API, `GET /api/libros` («a igual fecha, el último marcado primero») es el contrato único. Se completa §Datos para que lo pueda cumplir y el contrato no cambia. Al juntarlo con un criterio que ya existe, T-01 no pasa de 8 criterios (regla 5).
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-04** · `docs/specs/hito-1.md` § Estados de la página
  **Clase:** refuerza
  **Bloqueante:** B1
  **Qué pasa:** (B1) La celda Cargando × «Se añade un libro» exige otra carga al terminar la actual, pero las tres celdas que resuelven esa carga llevan incondicionalmente a Con datos, Vacía o Con error. En esos estados se ignoran las respuestas de la segunda carga. El libro recién añadido puede quedar invisible pese al 201.
  **Cambio:** En docs/specs/hito-1.md, §Estados de la página, fila Cargando. La celda «Se añade un libro» pasaría a decir: «Anota que hay que pedir los datos otra vez al acabar la carga en curso; sigue en Cargando». Las tres celdas que cierran la carga empezarían así: «Si se anotó un alta durante esta carga, pide los datos otra vez sin mostrar este resultado; sigue en Cargando. Si no, …», y después iría el texto actual de cada una («Muestra el recuento y las dos listas; pasa a Con datos», «… pasa a Vacía», «… pasa a Con error»). No queda ninguna celda vacía.
  **Apoyo:** Regla 4 (cada celda dice qué pasa y a qué estado va) y docs/producto.md, CU-01 («El libro aparece en la lista como pendiente»). También T-03, cuarto criterio: con un 201, el libro aparece en los pendientes sin recargar la página.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-06** · `docs/specs/hito-1.tareas.yaml` § T-02
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** T-02 y T-04 consumen la API, pero ninguna incluye `../diseno.md#api` entre sus referencias. En T-02 ya aparece una discrepancia sobre el nombre del contador en la sección que cita.
  **Cambio:** En docs/specs/hito-1.tareas.yaml añadiría "../diseno.md#api" a la `especificacion` de T-02 (tras "hito-1.md#estados-de-la-página") y a la de T-04 (tras "hito-1.md#título-con-el-año"). El ancla existe: «### API» en docs/diseno.md. Es la primera de dos mejoras aceptadas en esta vuelta.
  **Apoyo:** Regla 3: cuesta una línea y evita un fallo probable, como el de `total` frente a `leidos` (V1-R-10). docs/diseno.md, §API, dice que es el «contrato único entre la web y el servicio», y T-03 ya lo cita.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-08** · `docs/specs/hito-1.md` § Título con el año
  **Clase:** refuerza
  **Bloqueante:** no
  **Qué pasa:** Falta la tabla de estados del título. El texto distingue el título base y el título con año, pero no aclara qué ocurre cuando, después de mostrar el año, se vuelve a pedir el resumen y tarda o falla.
  **Cambio:** En docs/specs/hito-1.md, §Título con el año, cambiaría la última frase por esta: «Mientras no ha llegado ninguna respuesta, o si falla antes de que llegue alguna, el título sigue siendo «Mis lecturas»; una vez puesto el año, se conserva mientras se vuelve a pedir el resumen y si esa petición falla.» Debajo iría «### Estados del título» con esta tabla: - Sin año: si se pide el resumen, sigue «Mis lecturas» y se queda en Sin año. Si llega la respuesta, pone «Mis lecturas · AAAA» con su `anio` y pasa a Con año. Si falla, sigue «Mis lecturas» y se queda en Sin año. - Con año: si se pide el resumen, conserva el título con el año y se queda en Con año. Si llega la respuesta, pone el `anio` de esa respuesta y se queda en Con año. Si falla, conserva el último año recibido y se queda en Con año. En docs/specs/hito-1.tareas.yaml, T-04: el segundo criterio quedaría «Mientras GET /api/resumen no ha respondido nunca, o si falla antes de responder, el <title> sigue siendo «Mis lecturas»; una vez puesto el año, una recarga que tarda o falla lo conserva». El tercero, «Un test sin navegador comprueba la tabla «Estados del título» en todas sus celdas, con un año fijo en la respuesta simulada».
  **Apoyo:** Regla 4: el título tiene dos estados y le falta su tabla. Se elige conservar el año porque así lo dice docs/specs/hito-1.md, §Estados de la página: «Mientras está en Cargando tras haber mostrado datos, sigue mostrando los anteriores».
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-09** · `docs/specs/hito-1.md` § Validación funcional
  **Clase:** contradiccion-interna
  **Bloqueante:** no
  **Qué pasa:** La comprobación manual fija «Mis lecturas · 2026», aunque T-04 exige el año que devuelve el servicio. A partir de 2027 una implementación correcta dejaría de coincidir con el texto esperado.
  **Cambio:** En docs/specs/hito-1.md, §Validación funcional, primera comprobación 👁, cambiaría «el título «Mis lecturas · 2026» (el año en curso)» por «el título «Mis lecturas · AAAA», con AAAA el año en curso de la máquina».
  **Apoyo:** El mismo punto dice «2026» y también «el año en curso», que dejan de coincidir a partir de 2027. Se elige la versión coherente con docs/diseno.md, §API, Invariantes («el año en curso» sale de la fecha local de la máquina del servicio), y con T-04. Hoy es 2026-12-21, así que la comprobación puede hacerse ya en 2027.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-10** · `docs/specs/hito-1.md` § Página principal
  **Clase:** contradiccion-interna
  **Bloqueante:** no
  **Qué pasa:** El encabezado toma el recuento de `total`, mientras que `docs/diseno.md` § API define la respuesta de `GET /api/resumen` con `anio` y `leidos`. T-02 remite al primero y T-01 debe respetar el segundo. ¿Qué campo debe usar la web?
  **Cambio:** En docs/specs/hito-1.md, §Página principal, punto 1, cambiaría «con el `total` de `GET /api/resumen`» por «con el `leidos` de `GET /api/resumen`».
  **Apoyo:** docs/diseno.md, §API: `GET /api/resumen` devuelve `{"anio": AAAA, "leidos": entero}`, y es el «contrato único» que las tareas citan «sin repetirlo con otras palabras». Lo que ve el usuario no cambia.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-11** · `docs/specs/hito-1.tareas.yaml` § T-02
  **Clase:** contradiccion-interna
  **Bloqueante:** no
  **Qué pasa:** El último criterio permite elegir una fecha anterior al marcar un libro. CU-02 de `docs/producto.md` prohíbe elegir otra fecha, `docs/diseno.md` § API no admite datos en esa petición y la tabla de la página pasa directamente a Guardando. ¿Se permite elegir la fecha?
  **Cambio:** En docs/specs/hito-1.tareas.yaml, T-02, quitaría el último criterio («Al pulsar «Marcar como leído», la página pide la fecha de lectura…»). T-02 se queda con 7 criterios y marca con la fecha de hoy, como dice CU-02. El comportamiento del producto definido en docs/producto.md no cambia.
  **Apoyo:** El criterio contradice tres documentos, que coinciden entre sí: docs/producto.md, CU-02 («no se puede elegir otra»), docs/diseno.md, §API (`POST …/leido` no recibe nada) y docs/specs/hito-1.md, §Servicio y API («sin añadir ni quitar nada»). Tampoco se puede cumplir sin ampliar el contrato. Se elige la versión de producto.md.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
