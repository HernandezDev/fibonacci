import { describe, expect, it } from "vitest";

import { emailToken, emailTokens, type TokenDeMail } from "./tokens";

describe("emailToken", () => {
  it("deja un hex en minúsculas y con 6 dígitos", () => {
    expect(emailToken("colors.brand.navy")).toBe("#002045");
    expect(emailToken("colors.white")).toBe("#ffffff");
  });

  it("pasa oklch() a hex", () => {
    expect(emailToken("colors.red.600")).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("resuelve un semantic token a su valor base", () => {
    expect(emailToken("colors.heading")).toBe("#002045");
    expect(emailToken("colors.danger")).toBe(emailToken("colors.red.600"));
  });

  it("resuelve un borde compuesto con su color", () => {
    expect(emailToken("borders.base")).toBe("1px solid #e0e3e5");
  });

  it("pasa la transparencia (/70) a rgba() con comas", () => {
    expect(emailToken("colors.primary.text.muted")).toBe("rgba(255, 255, 255, 0.7)");
    expect(emailToken("colors.primary.border")).toBe("rgba(255, 255, 255, 0.1)");
  });

  it("acepta un color con /NN", () => {
    expect(emailToken("colors.heading/20")).toBe("rgba(0, 32, 69, 0.2)");
    expect(emailToken("colors.white/100")).toBe("#ffffff");
    expect(emailToken("colors.red.600/50")).toMatch(/^rgba\(\d+, \d+, \d+, 0\.5\)$/);
    expect(emailTokens("spacing.2", "colors.white/70")).toBe("8px rgba(255, 255, 255, 0.7)");
  });

  it("tira error con una opacidad fuera de 0 a 100 o no entera", () => {
    expect(() => emailToken("colors.white/150")).toThrow(/entero de 0 a 100/);
    expect(() => emailToken("colors.white/2.5")).toThrow(/entero de 0 a 100/);
  });

  it("pasa la sintaxis de espacios a rgba() con comas", () => {
    // Una de las sombras del preset: `0 1px 3px 0 rgb(0 0 0 / 0.1), ...`.
    expect(emailToken("shadows.sm")).not.toMatch(/\/|oklch|var\(/);
    expect(emailToken("shadows.sm")).toContain("rgba(0, 0, 0, 0.1)");
  });

  it("pasa rem a px", () => {
    expect(emailToken("spacing.4")).toBe("16px");
    expect(emailTokens("spacing.2", 0, "spacing.4")).toBe("8px 0 16px");
  });

  it("rechaza los espaciados negativos con un error propio", () => {
    // `TokenDeMail` no los acepta: el `as` simula uno que llega igual.
    expect(() => emailToken("spacing.-1" as TokenDeMail)).toThrow(
      'emailToken: "spacing.-1" es un margen negativo: Gmail y Outlook no los soportan en los mails',
    );
  });

  it("tira error con un token que no existe", () => {
    expect(() => emailToken("colors.no.existe" as TokenDeMail)).toThrow(/no se pudo resolver/);
  });
});
