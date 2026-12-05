import { describe, expect, it } from "vitest";

import { mensajeDeErrorAuth, mensajeDeErrorGoogle } from "./errores-auth";

describe("mensajeDeErrorAuth", () => {
  it("traduce por código", () => {
    expect(mensajeDeErrorAuth({ code: "INVALID_OTP", status: 400 })).toBe(
      "El código no es correcto.",
    );
    expect(
      mensajeDeErrorAuth({ code: "INVALID_EMAIL_OR_PASSWORD", status: 401 }),
    ).toBe("El email o la contraseña no son correctos.");
  });

  it("el rate limit gana aunque venga un código", () => {
    expect(mensajeDeErrorAuth({ status: 429 })).toMatch(/Demasiados intentos/);
    expect(mensajeDeErrorAuth({ code: "INVALID_OTP", status: 429 })).toMatch(
      /Esperá un minuto/,
    );
  });

  it("no revela si un email tiene cuenta", () => {
    const generico = mensajeDeErrorAuth({ status: 500 });
    expect(mensajeDeErrorAuth({ code: "USER_NOT_FOUND", status: 400 })).toBe(
      generico,
    );
    expect(
      mensajeDeErrorAuth({ code: "USER_ALREADY_EXISTS", status: 422 }),
    ).toBe(generico);
  });

  it("sin código o con uno desconocido, un mensaje genérico", () => {
    expect(mensajeDeErrorAuth({ status: 500 })).toBe(
      "No se pudo completar. Probá de nuevo.",
    );
    expect(mensajeDeErrorAuth({ code: "toString", status: 400 })).toBe(
      "No se pudo completar. Probá de nuevo.",
    );
  });
});

describe("mensajeDeErrorGoogle", () => {
  it("explica la cuenta sin vincular", () => {
    expect(mensajeDeErrorGoogle("account_not_linked")).toMatch(
      /recuperá la contraseña/,
    );
  });

  it("cualquier otro error, un mensaje genérico", () => {
    expect(mensajeDeErrorGoogle("invalid_code")).toBe(
      "No se pudo iniciar sesión con Google. Probá de nuevo.",
    );
  });
});
