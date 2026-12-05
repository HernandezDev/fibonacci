import { describe, expect, it } from "vitest";

import { armarMail } from "./armar";
import Codigo, { asuntoDelCodigo } from "./plantillas/codigo";

// Está fuera de `plantillas/` para que la vista previa no la liste.
describe("plantilla del código", () => {
  it("muestra el código, para qué es y cuándo vence", async () => {
    const { html, texto } = await armarMail(
      <Codigo tipo="forget-password" codigo="482913" minutos={5} />,
    );
    expect(html).toContain("482913");
    expect(texto).toContain("482913");
    expect(texto).toContain("contraseña nueva");
    expect(texto).toContain("Vence en 5 minutos");
  });

  it("cambia el texto y el asunto según el tipo", async () => {
    const { texto } = await armarMail(
      <Codigo tipo="email-verification" codigo="482913" minutos={5} />,
    );
    expect(texto).toContain("crear tu cuenta");
    expect(texto).not.toContain("contraseña nueva");
    expect(asuntoDelCodigo("email-verification")).not.toBe(
      asuntoDelCodigo("forget-password"),
    );
  });
});
