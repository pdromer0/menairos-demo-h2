import { useCallback, useEffect, useReducer, useRef } from "react";
import { AltaDeLibro } from "./alta";
import { type Accion, type AlResumen, cambiarLectura, type Libro, pedirDatos } from "./api";
import { type Estado, estadoInicial, hayLibros, puedeCambiar, reducir } from "./estado";
import { fechaLegible, textoRecuento } from "./formato";
import { reducirTitulo, tituloDe, tituloInicial } from "./titulo";

/**
 * Runs the page's state machine (estado.ts) and does what its states ask for: asks for the data
 * whenever `solicitud` changes, and sends the change while it is in `guardando`.
 */
export function useLecturas() {
  const [estado, despachar] = useReducer(reducir, estadoInicial);
  // The title follows the summary alone (titulo.ts), whatever the lists or the page do.
  const [estadoTitulo, despacharTitulo] = useReducer(reducirTitulo, tituloInicial);

  // The summary request in flight. It is cancelled only when a newer request takes over or the page
  // goes away, not when the lists fail first: its answer still sets the title.
  const resumenEnVuelo = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      resumenEnVuelo.current?.abort();
    },
    [],
  );

  // The effect keys are null while nothing is asked, so each one runs once per request.
  const solicitud = estado.fase === "cargando" ? estado.solicitud : null;
  useEffect(() => {
    if (solicitud === null) {
      return;
    }
    const control = new AbortController();
    const controlResumen = new AbortController();
    resumenEnVuelo.current?.abort();
    resumenEnVuelo.current = controlResumen;
    despacharTitulo({ tipo: "pide", solicitud });
    // Not guarded by `control.signal`: the title decides by the request number, not by the page.
    const alResumen: AlResumen = (resumen) =>
      despacharTitulo(
        resumen === null
          ? { tipo: "falla", solicitud }
          : { tipo: "llega", solicitud, anio: resumen.anio },
      );
    pedirDatos(control.signal, alResumen, controlResumen.signal).then(
      (datos) => {
        if (!control.signal.aborted) {
          despachar({ tipo: "datos", solicitud, datos });
        }
      },
      () => {
        if (!control.signal.aborted) {
          despachar({ tipo: "fallo-carga", solicitud });
        }
      },
    );
    return () => control.abort();
  }, [solicitud]);

  const cambio = estado.cambio;
  useEffect(() => {
    if (cambio === null) {
      return;
    }
    let vigente = true;
    cambiarLectura(cambio.id, cambio.accion).then((resultado) => {
      if (vigente) {
        despachar({ tipo: "cambio-resuelto", resultado });
      }
    });
    return () => {
      vigente = false;
    };
  }, [cambio]);

  return { estado, despachar, titulo: tituloDe(estadoTitulo) } as const;
}

/** Where the keyboard focus goes when the data arrive after a reader's action. */
type Destino = { tipo: "libro"; id: number } | { tipo: "reintentar" };

function enfocar(selector: string): boolean {
  const elemento = document.querySelector<HTMLElement>(selector);
  elemento?.focus();
  return elemento !== null;
}

/**
 * Keeps the focus on screen (diseno.md §Aspecto). The pressed button is `aria-disabled`, not
 * `disabled`, so it keeps the focus while the change is saved; when the data arrive its row may
 * be a new node in the other list (or gone), so the focus goes to that book's button, to
 * «Reintentar» if the load failed, or to the heading. Returns the function that says where the focus has to go. It never takes the focus
 * from a reader who has moved to another element meanwhile.
 */
function useFoco(estado: Estado): (destino: Destino) => void {
  const pendiente = useRef<Destino | null>(null);
  useEffect(() => {
    const destino = pendiente.current;
    if (destino === null || estado.fase === "guardando") {
      return;
    }
    if (estado.fase === "cargando") {
      // «Reintentar» is gone while loading: the loading text holds the focus until the answer.
      if (destino.tipo === "reintentar") {
        enfocar('[data-foco="cargando"]');
      }
      return;
    }
    pendiente.current = null;
    const activo = document.activeElement;
    const sinFoco =
      activo === null || activo === document.body || activo.matches('[data-foco="cargando"]');
    if (!sinFoco) {
      return;
    }
    // The first one that is on screen: the book's button, «Reintentar» (the load failed), the heading.
    const selectores = [
      destino.tipo === "libro" ? `button[data-libro="${destino.id}"]` : null,
      '[data-foco="reintentar"]',
      '[data-foco="titulo"]',
    ];
    selectores.some((selector) => selector !== null && enfocar(selector));
  }, [estado]);
  return (destino) => {
    pendiente.current = destino;
  };
}

interface FilaProps {
  libro: Libro;
  boton: string;
  accion: Accion;
  desactivado: boolean;
  alPulsar: (id: number, accion: Accion) => void;
}

// Titles and authors are children of React elements: they are text, never HTML.
function Fila({ libro, boton, accion, desactivado, alPulsar }: FilaProps) {
  const idTitulo = `titulo-${libro.id}`;
  return (
    <li className="libro">
      <div className="datos">
        <span className="titulo" id={idTitulo}>
          {libro.titulo}
        </span>
        <span className="autor">{libro.autor}</span>
        {libro.fecha_lectura !== null && (
          <span className="fecha">
            Leído el <time dateTime={libro.fecha_lectura}>{fechaLegible(libro.fecha_lectura)}</time>
          </span>
        )}
      </div>
      <button
        type="button"
        aria-describedby={idTitulo}
        aria-disabled={desactivado}
        data-libro={libro.id}
        onClick={() => {
          // Not `disabled`, so the button keeps the focus: a click while it is off does nothing.
          if (!desactivado) {
            alPulsar(libro.id, accion);
          }
        }}
      >
        {boton}
      </button>
    </li>
  );
}

interface ListaProps {
  titulo: string;
  libros: Libro[];
  boton: string;
  accion: Accion;
  desactivado: boolean;
  alPulsar: (id: number, accion: Accion) => void;
}

function Lista({ titulo, libros, ...fila }: ListaProps) {
  return (
    <section aria-label={titulo}>
      <h2>{titulo}</h2>
      {libros.length === 0 ? (
        <p className="vacio">Ninguno todavía</p>
      ) : (
        <ul className="libros">
          {libros.map((libro) => (
            <Fila key={libro.id} libro={libro} {...fila} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Cuerpo({
  estado,
  alPulsar,
  alReintentar,
}: {
  estado: Estado;
  alPulsar: (id: number, accion: Accion) => void;
  alReintentar: () => void;
}) {
  if (estado.fase === "con-error") {
    return (
      <div>
        <p className="error" role="alert">
          No se pudieron cargar tus libros
        </p>
        <button type="button" data-foco="reintentar" onClick={alReintentar}>
          Reintentar
        </button>
      </div>
    );
  }
  const { datos } = estado;
  if (datos === null) {
    return (
      <p role="status" tabIndex={-1} data-foco="cargando">
        Cargando…
      </p>
    );
  }
  if (!hayLibros(datos)) {
    return <p className="vacio">Aún no hay libros. Añade el primero</p>;
  }
  const desactivado = !puedeCambiar(estado);
  return (
    <>
      <Lista
        titulo="Pendientes"
        libros={datos.pendientes}
        boton="Marcar como leído"
        accion="leido"
        desactivado={desactivado}
        alPulsar={alPulsar}
      />
      <Lista
        titulo="Leídos"
        libros={datos.leidos}
        boton="Devolver a pendiente"
        accion="pendiente"
        desactivado={desactivado}
        alPulsar={alPulsar}
      />
    </>
  );
}

/** The main page (hito-1.md §Página principal), top to bottom: heading, count, message, lists. */
export function Lecturas() {
  const { estado, despachar, titulo } = useLecturas();
  // Also on the first render, so the title is «Mis lecturas» even if the page was not served
  // with it (the static index.html already is).
  useEffect(() => {
    document.title = titulo;
  }, [titulo]);
  const recordarFoco = useFoco(estado);
  const alAnadir = useCallback(() => despachar({ tipo: "libro-anadido" }), [despachar]);
  return (
    <main className="pagina">
      <h1 tabIndex={-1} data-foco="titulo">
        Mis lecturas
      </h1>
      {estado.datos !== null && (
        <p className="recuento">{textoRecuento(estado.datos.resumen.total)}</p>
      )}
      {estado.mensaje !== null && (
        <p className="mensaje" role="alert">
          {estado.mensaje}
        </p>
      )}
      <AltaDeLibro alAnadir={alAnadir} />
      <Cuerpo
        estado={estado}
        alPulsar={(id, accion) => {
          recordarFoco({ tipo: "libro", id });
          despachar({ tipo: "cambiar", id, accion });
        }}
        alReintentar={() => {
          recordarFoco({ tipo: "reintentar" });
          despachar({ tipo: "reintentar" });
        }}
      />
    </main>
  );
}
