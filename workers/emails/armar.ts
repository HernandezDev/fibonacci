import { render, toPlainText } from "@react-email/components";
import type { ReactElement } from "react";

// Una plantilla de React Email → `{ html, texto }`, lo que pide `enviarMail`.
// El texto sale del mismo HTML: se renderiza una sola vez.
export async function armarMail(plantilla: ReactElement) {
  const html = await render(plantilla);
  return { html, texto: toPlainText(html) };
}
