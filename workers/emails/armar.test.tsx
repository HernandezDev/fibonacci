import { Text } from "@react-email/components";
import { describe, expect, it } from "vitest";

import { armarMail } from "./armar";
import { MailBase } from "./MailBase";

describe("armarMail", () => {
  it("devuelve el HTML y el texto con el contenido", async () => {
    const { html, texto } = await armarMail(
      <MailBase vistaPrevia="Tu código">
        <Text>Tu código es 123456</Text>
      </MailBase>,
    );
    expect(html).toContain("Tu código es 123456");
    expect(texto).toContain("Instituto ƒibonacci");
    expect(texto).toContain("Tu código es 123456");
    expect(texto).not.toContain("<");
  });

  it("no deja colores ni medidas que los clientes de correo no entienden", async () => {
    const { html } = await armarMail(
      <MailBase vistaPrevia="Prueba">
        <Text>Hola</Text>
      </MailBase>,
    );
    expect(html).not.toMatch(/var\(|oklch|\drem\b/);
    expect(html).toContain("#002045");
  });
});
