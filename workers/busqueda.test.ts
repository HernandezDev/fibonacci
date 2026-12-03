import { describe, expect, it } from "vitest";

import { escaparLike } from "./busqueda";

// `coincide` arma SQL: se prueba contra la base (ver "Profesores y materias"
// en CLAUDE.md). Acá, lo que es lógica pura.
describe("escaparLike", () => {
  it("escapa los comodines y la barra", () => {
    expect(escaparLike("100%_a\\b")).toBe("100\\%\\_a\\\\b");
  });

  it("deja igual el texto común", () => {
    expect(escaparLike("Álgebra lineal")).toBe("Álgebra lineal");
  });
});
