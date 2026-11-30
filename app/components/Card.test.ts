import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useLocale } from "~/lib/locale";

import { Card, CardAcciones, CardHorario, CardTitulo } from "./Card";

// Se renderiza a texto HTML (sin navegador) y se miran textos y estructura, no
// los nombres de las clases de Panda.

// CardHorario usa useLocale(), que lee un contexto del layout `spa`: acá se
// reemplaza por una función falsa. (vi.mock se ejecuta antes que los imports.)
vi.mock("~/lib/locale", () => ({ useLocale: vi.fn() }));

// Decide qué devuelve useLocale() en la prueba.
function fijarZona(zona: string) {
  const valor = {
    locale: new Intl.Locale("es-AR"),
    zona,
    hora: new Intl.DateTimeFormat("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: zona,
    }),
    fecha: new Intl.DateTimeFormat("es-AR", {
      day: "numeric",
      month: "numeric",
      timeZone: zona,
    }),
  } satisfies ReturnType<typeof useLocale>;
  vi.mocked(useLocale).mockReturnValue(valor);
}

// Un turno de ejemplo: martes 24/11/2026 de 21:00 a 22:00 en Buenos Aires
// (00:00 a 01:00 del 25 en UTC).
const INICIA = new Date("2026-11-25T00:00:00Z");
const TERMINA = new Date("2026-11-25T01:00:00Z");

// Saca el valor del atributo class del <article>.
function claseDeLaCard(html: string): string {
  return html.match(/^<article class="([^"]*)"/)?.[1] ?? "";
}

describe("Card", () => {
  it("es un <article> que dibuja sus children en el orden en que llegan", () => {
    const html = renderToStaticMarkup(
      createElement(
        Card,
        null,
        createElement("h3", null, "Álgebra"),
        createElement("p", null, "Laura"),
      ),
    );
    expect(html).toMatch(/^<article/); // la cáscara
    expect(html).toMatch(/<h3>Álgebra<\/h3><p>Laura<\/p>/); // los children, sin tocar y en orden
  });

  it("no necesita useLocale() (sirve fuera de las rutas SPA)", () => {
    vi.mocked(useLocale).mockImplementation(() => {
      throw new Error("useLocale fuera de la SPA");
    });
    expect(() =>
      renderToStaticMarkup(createElement(Card, null, "contenido")),
    ).not.toThrow();
  });

  it("cada tipo da una superficie distinta, y turno es el de por defecto", () => {
    const de = (tipo?: "turno" | "clase") =>
      claseDeLaCard(renderToStaticMarkup(createElement(Card, { tipo, children: "x" })));
    expect(de("turno")).not.toBe(de("clase"));
    expect(de()).toBe(de("turno"));
  });

  it("suma el className de afuera y pasa los atributos al <article>", () => {
    const html = renderToStaticMarkup(
      createElement(Card, {
        className: "extra",
        "aria-label": "Turno",
        children: "x",
      }),
    );
    expect(claseDeLaCard(html).split(" ")).toContain("extra");
    expect(html).toContain('aria-label="Turno"');
  });
});

describe("CardHorario", () => {
  beforeEach(() => vi.mocked(useLocale).mockReset());

  it("muestra fecha y horas en la zona del usuario, con el instante en <time>", () => {
    fijarZona("America/Argentina/Buenos_Aires");
    const html = renderToStaticMarkup(
      createElement(CardHorario, { inicia: INICIA, termina: TERMINA }),
    );
    expect(html).toMatch(/datetime="2026-11-25T00:00:00.000Z"/i); // el instante, en UTC
    expect(html).toContain(">24/11, 21:00 a 22:00<"); // el 24, no el 25 de UTC
  });

  it("cambia con la zona: en Tokio ya es el 25", () => {
    fijarZona("Asia/Tokyo");
    const html = renderToStaticMarkup(
      createElement(CardHorario, { inicia: INICIA, termina: TERMINA }),
    );
    expect(html).toContain(">25/11, 09:00 a 10:00<");
  });
});

describe("CardTitulo", () => {
  it("por defecto es un <h3> con el texto", () => {
    const html = renderToStaticMarkup(
      createElement(CardTitulo, null, "Álgebra"),
    );
    expect(html).toMatch(/^<h3 class="[^"]+">Álgebra<\/h3>$/);
  });

  it("nivel cambia la etiqueta y no el estilo", () => {
    const de = (nivel?: 1 | 2 | 3) =>
      renderToStaticMarkup(createElement(CardTitulo, { nivel, children: "x" }));
    expect(de(1)).toMatch(/^<h1 class="[^"]+">x<\/h1>$/);
    expect(de(2)).toMatch(/^<h2 /);
    const clase = (html: string) => html.match(/class="([^"]*)"/)?.[1];
    expect(clase(de(1))).toBe(clase(de(3)));
  });

  it("suma el className de afuera", () => {
    const html = renderToStaticMarkup(
      createElement(CardTitulo, { className: "extra", children: "x" }),
    );
    expect(html.match(/class="([^"]*)"/)?.[1].split(" ")).toContain("extra");
  });
});

describe("CardAcciones", () => {
  it("dibuja sus children", () => {
    const html = renderToStaticMarkup(
      createElement(CardAcciones, null, createElement("button", null, "Reservar")),
    );
    expect(html).toContain("<button>Reservar</button>");
  });
});
