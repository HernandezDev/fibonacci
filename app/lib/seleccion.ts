export type TurnoSeleccionado = {
  profesorId: string;
  profesorNombre: string;
  materiaId: string;
  materiaNombre: string;
  precioPorBloque: number;
  inicio: string;
  fin: string;
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function esTexto(valor: unknown): valor is string {
  return typeof valor === "string" && valor.trim().length > 0;
}

function esTurnoSeleccionado(valor: unknown): valor is TurnoSeleccionado {
  if (typeof valor !== "object" || valor === null) return false;
  if (
    !("profesorId" in valor) ||
    !("profesorNombre" in valor) ||
    !("materiaId" in valor) ||
    !("materiaNombre" in valor) ||
    !("precioPorBloque" in valor) ||
    !("inicio" in valor) ||
    !("fin" in valor)
  ) {
    return false;
  }

  return (
    typeof valor.profesorId === "string" &&
    UUID.test(valor.profesorId) &&
    esTexto(valor.profesorNombre) &&
    typeof valor.materiaId === "string" &&
    UUID.test(valor.materiaId) &&
    esTexto(valor.materiaNombre) &&
    typeof valor.precioPorBloque === "number" &&
    Number.isSafeInteger(valor.precioPorBloque) &&
    valor.precioPorBloque > 0 &&
    typeof valor.inicio === "string" &&
    Number.isFinite(Date.parse(valor.inicio)) &&
    typeof valor.fin === "string" &&
    Number.isFinite(Date.parse(valor.fin)) &&
    Date.parse(valor.fin) > Date.parse(valor.inicio)
  );
}

export function claveDeTurno(turno: TurnoSeleccionado) {
  return `${turno.profesorId}-${turno.inicio}-${turno.materiaId}`;
}

export function turnosSeSuperponen(
  a: Pick<TurnoSeleccionado, "inicio" | "fin">,
  b: Pick<TurnoSeleccionado, "inicio" | "fin">,
) {
  return Date.parse(a.inicio) < Date.parse(b.fin) &&
    Date.parse(b.inicio) < Date.parse(a.fin);
}

export type MotivoDeSeleccion =
  | "invalido"
  | "pasado"
  | "repetido"
  | "superpuesto";

export function motivoParaAgregar(
  turno: TurnoSeleccionado,
  seleccion: TurnoSeleccionado[],
  ahora = Date.now(),
): MotivoDeSeleccion | null {
  if (!esTurnoSeleccionado(turno)) return "invalido";
  if (Date.parse(turno.inicio) <= ahora) return "pasado";
  if (seleccion.some((elegido) => claveDeTurno(elegido) === claveDeTurno(turno))) {
    return "repetido";
  }
  if (seleccion.some((elegido) => turnosSeSuperponen(turno, elegido))) {
    return "superpuesto";
  }
  return null;
}

export function normalizarSeleccion(valor: unknown, ahora = Date.now()) {
  if (!Array.isArray(valor)) return [];

  const seleccion: TurnoSeleccionado[] = [];
  for (const turno of valor) {
    if (!esTurnoSeleccionado(turno)) continue;
    if (Date.parse(turno.inicio) <= ahora) continue;
    if (motivoParaAgregar(turno, seleccion, ahora)) continue;
    seleccion.push(turno);
  }
  return seleccion;
}
