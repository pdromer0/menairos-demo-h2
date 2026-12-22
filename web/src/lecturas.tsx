import { useEffect, useReducer } from "react";
import { type Accion, cambiarLectura, type Libro, pedirDatos } from "./api";
import { type Estado, estadoInicial, hayLibros, puedeCambiar, reducir } from "./estado";
import { fechaLegible, textoRecuento } from "./formato";

/**
 * Runs the page's state machine (estado.ts) and does what its states ask for: asks for the data
 * whenever `solicitud` changes, and sends the change while it is in `guardando`.
 */
export function useLecturas() {
  const [estado, despachar] = useReducer(reducir, estadoInicial);

  // The effect keys are null while nothing is asked, so each one runs once per request.
  const solicitud = estado.fase === "cargando" ? estado.solicitud : null;
  useEffect(() => {
    if (solicitud === null) {
      return;
    }
    const control = new AbortController();
    pedirDatos(control.signal).then(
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

  return { estado, despachar };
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
        disabled={desactivado}
        onClick={() => alPulsar(libro.id, accion)}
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
        <button type="button" onClick={alReintentar}>
          Reintentar
        </button>
      </div>
    );
  }
  const { datos } = estado;
  if (datos === null) {
    return <p role="status">Cargando…</p>;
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
  const { estado, despachar } = useLecturas();
  return (
    <main className="pagina">
      <h1>Mis lecturas</h1>
      {estado.datos !== null && (
        <p className="recuento">{textoRecuento(estado.datos.resumen.total)}</p>
      )}
      {estado.mensaje !== null && (
        <p className="mensaje" role="alert">
          {estado.mensaje}
        </p>
      )}
      <Cuerpo
        estado={estado}
        alPulsar={(id, accion) => despachar({ tipo: "cambiar", id, accion })}
        alReintentar={() => despachar({ tipo: "reintentar" })}
      />
    </main>
  );
}
