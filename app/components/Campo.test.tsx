import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CampoContrasena } from "./Campo";

describe("CampoContrasena", () => {
  it("arranca oculta, con el botón para mostrarla", () => {
    const html = renderToStaticMarkup(
      <CampoContrasena etiqueta="Contraseña" name="password" />,
    );
    expect(html).toContain('type="password"');
    expect(html).toContain('aria-label="Mostrar contraseña"');
    expect(html).toContain('aria-pressed="false"');
    // El botón no envía el formulario.
    expect(html).toContain('type="button"');
  });

  it("la etiqueta apunta al campo y el error queda enlazado", () => {
    const html = renderToStaticMarkup(
      <CampoContrasena
        etiqueta="Contraseña"
        id="clave"
        error="Muy corta"
      />,
    );
    expect(html).toContain('for="clave"');
    expect(html).toContain('aria-describedby="clave-error"');
    expect(html).toContain('aria-invalid="true"');
    // El mensaje lleva el ícono, oculto para los lectores de pantalla.
    expect(html).toMatch(/id="clave-error"[^>]*><svg[^>]*aria-hidden="true"/);
    expect(html).toContain("Muy corta");
  });
});
