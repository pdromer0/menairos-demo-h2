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
  // `setUTCFullYear` and not `Date.UTC`, which reads the years 0 to 99 as 1900 to 1999.
  const fecha = new Date(0);
  fecha.setUTCFullYear(anio, mes - 1, dia);
  // A date that does not exist (2026-02-31) rolls over to March: a real one comes back unchanged.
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
