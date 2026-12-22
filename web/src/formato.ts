const FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True if `valor` is a real calendar date written as `AAAA-MM-DD`. */
export function esFechaIso(valor: unknown): valor is string {
  if (typeof valor !== "string") {
    return false;
  }
  const partes = FECHA_ISO.exec(valor);
  if (!partes) {
    return false;
  }
  const [anio, mes, dia] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  // `Date.UTC` rolls 2026-02-31 over to March: a real date comes back unchanged.
  return (
    fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia
  );
}

/** `AAAA-MM-DD` → `DD/MM/AAAA`, by text: a `Date` would bring the time zone in. */
export function fechaLegible(iso: string): string {
  if (!esFechaIso(iso)) {
    throw new RangeError(`fecha no válida: ${iso}`);
  }
  const [anio, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${anio}`;
}

/** The sentence under the heading: «Este año llevas 1 libro leído», «… 2 libros leídos». */
export function textoRecuento(total: number): string {
  return `Este año llevas ${total} ${total === 1 ? "libro leído" : "libros leídos"}`;
}
