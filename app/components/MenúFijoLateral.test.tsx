import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { MenúFijoLateral } from "./MenúFijoLateral";

describe("MenúFijoLateral", () => {
  it("dibuja el menú fijo, la sección activa y el contenido adicional", () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        { initialEntries: ["/alumno/perfil"] },
        createElement(
          MenúFijoLateral,
          {
            title: "Panel de alumno",
            sections: [{ label: "Perfil", to: "/alumno/perfil" }],
          },
          createElement("button", null, "Cerrar sesión"),
        ),
      ),
    );

    expect(html).toMatch(/^<aside class="[^"]+" aria-labelledby="[^"]+">/);
    expect(html).toContain("<h2");
    expect(html).toContain("Panel de alumno");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(">Perfil</span></a>");
    expect(html).toContain("<button>Cerrar sesión</button>");
  });
});
