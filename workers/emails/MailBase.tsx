import { Body, Container, Head, Html, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

import { emailToken as token, emailTokens as lados } from "./tokens";

// Estructura común de todos los mails: una franja con el nombre del instituto
// arriba, el contenido en una caja blanca y una franja de pie. Las franjas
// ocupan todo el ancho; lo de adentro va en un `Container` de 560px, así todo
// queda alineado. Los estilos van en línea y con `emailToken` (ver tokens.ts):
// los clientes de correo no cargan el CSS de la app. Sin la fuente Inter:
// muchos clientes no cargan fuentes externas.
// Las franjas son `Section` (una tabla) y no `<header>` ni `<footer>`: varios
// clientes ignoran los estilos de las etiquetas de HTML5, y Outlook no pinta su
// fondo.
const fuente = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const ANCHO = "560px";

type Props = {
  // Texto que muestra la bandeja de entrada junto al asunto.
  vistaPrevia: string;
  children: ReactNode;
};

export function MailBase({ vistaPrevia, children }: Props) {
  return (
    <Html lang="es">
      <Head />
      <Preview>{vistaPrevia}</Preview>
      <Body style={{ fontFamily: fuente, margin: 0 }}>
        {/* El fondo va en esta tabla de ancho completo y no en `<body>`:
            algunos clientes descartan los estilos de `<body>`. Envuelve todo,
            así sigue siendo el fondo del mail. */}
        <Section style={{ backgroundColor: token("colors.mist.200") }}>
          <Section style={{ backgroundColor: token("colors.primary") }}>
            <Container style={{ maxWidth: ANCHO, padding: token("spacing.4") }}>
              <Text
                style={{
                  color: token("colors.primary.text"),
                  fontSize: token("fontSizes.lg"),
                  fontWeight: token("fontWeights.semibold"),
                  margin: 0,
                }}
              >
                {/* Como el `Logo` de la app, con la F como ícono de función. Va
                  el carácter ƒ y no el ícono de Phosphor: los clientes de correo
                  no muestran SVG. */}
                Instituto{" "}
                <span
                  style={{
                    fontSize: token("fontSizes.2xl"),
                    // Que la letra más grande no agrande la línea.
                    lineHeight: token("lineHeights.none"),
                  }}
                >
                  ƒ
                </span>
                ibonacci
              </Text>
            </Container>
          </Section>
          <Container style={{ maxWidth: ANCHO, padding: lados("spacing.6", "spacing.4") }}>
            <Section
              style={{
                backgroundColor: token("colors.white"),
                border: token("borders.tarjeta"),
                borderRadius: token("radii.lg"),
                padding: token("spacing.6"),
                color: token("colors.text"),
              }}
            >
              {children}
            </Section>
          </Container>
          <Section style={{ backgroundColor: token("colors.primary") }}>
            {/* El texto va en `primary.text.muted`, como los secundarios del
                footer de la landing. Lleva transparencia (`rgba()`), que Outlook
                clásico ignora: ahí hereda el `primary.text` (blanco) de este
                contenedor, y no el negro por defecto. */}
            <Container style={{ maxWidth: ANCHO, padding: token("spacing.4"), color: token("colors.primary.text") }}>
              <Text style={{ color: token("colors.primary.text.muted"), fontSize: token("fontSizes.xs"), margin: 0 }}>
                Recibiste este mail porque usás fibonacci.com.ar. No respondas a esta dirección: nadie la lee.
              </Text>
            </Container>
          </Section>
        </Section>
      </Body>
    </Html>
  );
}
