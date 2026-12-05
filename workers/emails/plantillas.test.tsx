import { describe, expect, it } from "vitest";

import { armarMail } from "./armar";
import RecuperacionContrasena, {
  asunto as asuntoRecuperacion,
} from "./plantillas/recuperacion-contrasena";
import VerificacionEmail, {
  asunto as asuntoVerificacion,
} from "./plantillas/verificacion-email";

// Están fuera de `plantillas/` para que la vista previa no las liste.
describe("mails con código", () => {
  it("verificación: el código, para qué es y cuándo vence", async () => {
    const { html, texto } = await armarMail(
      <VerificacionEmail codigo="482913" minutos={5} />,
    );
    expect(html).toContain("482913");
    expect(texto).toContain("482913");
    expect(texto).toContain("crear tu cuenta");
    expect(texto).toContain("Vence en 5 minutos");
  });

  it("recuperación: el código, para qué es y cuándo vence", async () => {
    const { texto } = await armarMail(
      <RecuperacionContrasena codigo="482913" minutos={5} />,
    );
    expect(texto).toContain("482913");
    expect(texto).toContain("contraseña nueva");
    expect(texto).not.toContain("crear tu cuenta");
    expect(texto).toContain("Vence en 5 minutos");
  });

  it("cada uno tiene su asunto", () => {
    expect(asuntoVerificacion).not.toBe(asuntoRecuperacion);
  });
});
