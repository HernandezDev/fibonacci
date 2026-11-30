import { describe, expect, it } from "vitest";

import {
  motivoParaAgregar,
  normalizarSeleccion,
  turnosSeSuperponen,
  type TurnoSeleccionado,
} from "./seleccion";

const AHORA = Date.parse("2026-11-29T15:00:00.000Z");

function turno(
  profesorId: string,
  inicio: string,
  fin: string,
): TurnoSeleccionado {
  return {
    profesorId,
    profesorNombre: "Laura",
    materiaId: "44444444-4444-4444-8444-444444444444",
    materiaNombre: "Geometría",
    precioPorBloque: 15_000,
    inicio,
    fin,
  };
}

describe("selección de turnos", () => {
  it("permite turnos contiguos y rechaza los que se pisan", () => {
    const primero = turno(
      "11111111-1111-4111-8111-111111111111",
      "2026-11-30T15:00:00.000Z",
      "2026-11-30T16:00:00.000Z",
    );
    const contiguo = turno(
      "22222222-2222-4222-8222-222222222222",
      "2026-11-30T16:00:00.000Z",
      "2026-11-30T17:00:00.000Z",
    );
    const superpuesto = turno(
      "33333333-3333-4333-8333-333333333333",
      "2026-11-30T15:30:00.000Z",
      "2026-11-30T16:30:00.000Z",
    );

    expect(turnosSeSuperponen(primero, contiguo)).toBe(false);
    expect(motivoParaAgregar(contiguo, [primero], AHORA)).toBeNull();
    expect(turnosSeSuperponen(primero, superpuesto)).toBe(true);
    expect(motivoParaAgregar(superpuesto, [primero], AHORA)).toBe(
      "superpuesto",
    );
  });

  it("no permite agregar de nuevo el mismo turno ni uno que ya empezó", () => {
    const turnoFuturo = turno(
      "11111111-1111-4111-8111-111111111111",
      "2026-11-30T15:00:00.000Z",
      "2026-11-30T16:00:00.000Z",
    );
    const turnoPasado = turno(
      "22222222-2222-4222-8222-222222222222",
      "2026-11-29T14:00:00.000Z",
      "2026-11-29T15:00:00.000Z",
    );

    expect(motivoParaAgregar(turnoFuturo, [turnoFuturo], AHORA)).toBe(
      "repetido",
    );
    expect(motivoParaAgregar(turnoPasado, [], AHORA)).toBe("pasado");
  });

  it("al cargar descarta datos inválidos, pasados, repetidos y superpuestos", () => {
    const valido = turno(
      "11111111-1111-4111-8111-111111111111",
      "2026-11-30T15:00:00.000Z",
      "2026-11-30T16:00:00.000Z",
    );
    const repetido = { ...valido };
    const superpuesto = turno(
      "22222222-2222-4222-8222-222222222222",
      "2026-11-30T15:30:00.000Z",
      "2026-11-30T16:30:00.000Z",
    );
    const pasado = turno(
      "33333333-3333-4333-8333-333333333333",
      "2026-11-29T14:00:00.000Z",
      "2026-11-29T15:00:00.000Z",
    );
    const invalido = { ...valido, materiaId: "no-es-un-uuid" };

    expect(
      normalizarSeleccion(
        [valido, repetido, superpuesto, pasado, invalido, null],
        AHORA,
      ),
    ).toEqual([valido]);
    expect(normalizarSeleccion("json inesperado", AHORA)).toEqual([]);
  });
});
