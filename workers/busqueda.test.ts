import { describe, expect, it } from "vitest";

import { contiene, escaparLike } from "./busqueda";

describe("escaparLike", () => {
  it("escapa los comodines y la barra", () => {
    expect(escaparLike("100%_a\\b")).toBe("100\\%\\_a\\\\b");
  });

  it("deja igual el texto común", () => {
    expect(escaparLike("Álgebra lineal")).toBe("Álgebra lineal");
  });
});

describe("contiene", () => {
  it("rodea el texto escapado con comodines", () => {
    expect(contiene("álg")).toBe("%álg%");
    expect(contiene("50%")).toBe("%50\\%%");
  });
});
