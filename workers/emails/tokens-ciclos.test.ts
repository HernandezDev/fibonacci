import { describe, expect, it, vi } from "vitest";

// Tokens semánticos inventados: los reales no tienen ciclos. Va en un archivo
// aparte porque `vi.mock` reemplaza el módulo para todo el archivo.
vi.mock("../../styled-system/tokens/semantic-base", () => ({
  semanticBase: {
    "colors.a": "{colors.b}",
    "colors.b": "{colors.a}",
    "colors.c": "{colors.c/50}",
    "colors.d": "{colors.e} {colors.e}",
    "colors.e": "#002045",
  },
}));

import { emailToken, type TokenDeMail } from "./tokens";

describe("emailToken con referencias circulares", () => {
  it("tira un error que muestra el ciclo", () => {
    expect(() => emailToken("colors.a" as TokenDeMail)).toThrow(
      "emailToken: referencia circular: colors.a → colors.b → colors.a",
    );
  });

  it("también a través de /NN", () => {
    expect(() => emailToken("colors.c" as TokenDeMail)).toThrow(/referencia circular: colors\.c → colors\.c/);
  });

  it("no confunde una referencia repetida con un ciclo", () => {
    expect(emailToken("colors.d" as TokenDeMail)).toBe("#002045 #002045");
  });
});
