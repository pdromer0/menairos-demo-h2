import { type FormEvent, useEffect, useReducer, useRef } from "react";
import { crearLibro } from "./api";
import {
  type Campo,
  type Envio,
  estaEnviando,
  FALTA_AUTOR,
  FALTA_TITULO,
  formularioInicial,
  reducir,
} from "./formulario";

/**
 * Runs the form's state machine (formulario.ts) and does what it asks for: posts the book once per
 * `envio`, and calls `alAnadir` when the API answers 201 so the page asks for its data again.
 */
export function useFormulario(alAnadir: () => void) {
  const [formulario, despachar] = useReducer(reducir, formularioInicial);

  // Posted once per `envio` object, kept in a ref: if the effect runs again while the book is still
  // being sent (a new `alAnadir`, say), a second `POST` would create a second book.
  const enviado = useRef<Envio | null>(null);
  const envio = formulario.envio;
  useEffect(() => {
    if (envio === null || enviado.current === envio) {
      return;
    }
    enviado.current = envio;
    crearLibro(envio.titulo, envio.autor).then((resultado) => {
      despachar({ tipo: "respuesta", resultado });
      if (resultado.tipo === "creado") {
        alAnadir();
      }
    });
  }, [envio, alAnadir]);

  return { formulario, despachar };
}

const FALTAS: Record<Campo, string> = { titulo: FALTA_TITULO, autor: FALTA_AUTOR };
const ETIQUETAS: Record<Campo, string> = { titulo: "Título", autor: "Autor" };

/** The form to add a book (hito-1.md §Añadir libros): two labelled fields and «Añadir». */
export function AltaDeLibro({ alAnadir }: { alAnadir: () => void }) {
  const { formulario, despachar } = useFormulario(alAnadir);
  const enviando = estaEnviando(formulario);

  // After each book created, the focus goes back to «Título», ready for the next one.
  const campoTitulo = useRef<HTMLInputElement>(null);
  const foco = formulario.foco;
  useEffect(() => {
    if (foco > 0) {
      campoTitulo.current?.focus();
    }
  }, [foco]);

  function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    despachar({ tipo: "enviar" });
  }

  const campos: Campo[] = ["titulo", "autor"];
  return (
    <form className="formulario" aria-label="Añadir un libro" noValidate onSubmit={alEnviar}>
      {campos.map((campo) => {
        const falta = formulario.faltan[campo];
        const id = `campo-${campo}`;
        return (
          <div className="campo" key={campo}>
            <label htmlFor={id}>{ETIQUETAS[campo]}</label>
            <input
              id={id}
              ref={campo === "titulo" ? campoTitulo : undefined}
              type="text"
              name={campo}
              autoComplete="off"
              value={formulario[campo]}
              // Not `disabled`: the fields keep the focus while sending, and what is typed
              // meanwhile would be lost with the 201.
              readOnly={enviando}
              aria-invalid={falta}
              aria-describedby={falta ? `falta-${campo}` : undefined}
              onChange={(evento) =>
                despachar({ tipo: "escribir", campo, valor: evento.target.value })
              }
            />
            {falta && (
              <p className="falta" id={`falta-${campo}`} role="alert">
                {FALTAS[campo]}
              </p>
            )}
          </div>
        );
      })}
      {formulario.error !== null && (
        // The API's message is text, never HTML.
        <p className="falta" role="alert">
          {formulario.error}
        </p>
      )}
      {/* Not `disabled`, so the button keeps the focus; a click while it is off does nothing. */}
      <button type="submit" aria-disabled={enviando}>
        Añadir
      </button>
    </form>
  );
}
