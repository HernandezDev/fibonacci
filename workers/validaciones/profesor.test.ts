import { describe, expect, it } from "vitest";

import { editarMiMateria } from "./profesor";

const error = (datos: unknown) => {
  const r = editarMiMateria.safeParse(datos);
  return r.success ? undefined : r.error.issues[0].message;
};

describe("editarMiMateria", () => {
  it("acepta activar, desactivar, cambiar el precio o las dos cosas", () => {
    expect(editarMiMateria.parse({ activo: true })).toEqual({ activo: true });
    expect(editarMiMateria.parse({ activo: false })).toEqual({ activo: false });
    expect(editarMiMateria.parse({ precioPorBloque: 8000 })).toEqual({
      precioPorBloque: 8000,
    });
    expect(
      editarMiMateria.parse({ activo: true, precioPorBloque: 8000 }),
    ).toEqual({ activo: true, precioPorBloque: 8000 });
  });

  it("descarta lo que no puede mandar el profesor", () => {
    expect(
      editarMiMateria.parse({ activo: true, habilitado: true, profesorId: "x" }),
    ).toEqual({ activo: true });
  });

  it("rechaza un pedido vacío", () => {
    expect(error({})).toBe("No hay nada para cambiar");
  });

  it("rechaza precios que no son enteros positivos que entren en la columna", () => {
    expect(error({ precioPorBloque: 0 })).toBe(
      "El precio tiene que ser mayor que 0",
    );
    expect(error({ precioPorBloque: -100 })).toBe(
      "El precio tiene que ser mayor que 0",
    );
    expect(error({ precioPorBloque: 99.5 })).toBe(
      "El precio tiene que ser un número entero",
    );
    expect(error({ precioPorBloque: 2 ** 31 })).toBeDefined();
    expect(error({ precioPorBloque: "8000" })).toBeDefined();
  });
});
