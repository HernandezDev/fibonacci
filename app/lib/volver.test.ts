import { describe, expect, it } from "vitest";

import { loginPara, rutaDeVuelta } from "./volver";

describe("rutaDeVuelta", () => {
  it("acepta rutas internas, con búsqueda y ancla", () => {
    expect(rutaDeVuelta("/alumno/reservar")).toBe("/alumno/reservar");
    expect(rutaDeVuelta("/alumno/reservar?materia=abc#x")).toBe(
      "/alumno/reservar?materia=abc#x",
    );
  });

  it("rechaza lo que no es una ruta de este sitio", () => {
    for (const valor of [
      null,
      "",
      "alumno/reservar",
      "https://evil.com",
      "//evil.com",
      "//evil.com/alumno",
      "/\\evil.com",
      "/\\/evil.com",
      "javascript:alert(1)",
    ]) {
      expect(rutaDeVuelta(valor), String(valor)).toBeNull();
    }
  });

  it("no vuelve al login", () => {
    expect(rutaDeVuelta("/login")).toBeNull();
    expect(rutaDeVuelta("/login?volver=/home")).toBeNull();
  });
});

describe("loginPara", () => {
  it("guarda la ruta y la búsqueda del pedido", () => {
    const destino = loginPara("http://localhost:5173/alumno/reservar?materia=abc");
    const volver = new URL(destino, "http://localhost").searchParams.get("volver");
    expect(destino.startsWith("/login?")).toBe(true);
    expect(volver).toBe("/alumno/reservar?materia=abc");
    expect(rutaDeVuelta(volver)).toBe("/alumno/reservar?materia=abc");
  });
});
