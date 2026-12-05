import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

import { emailToken as token, emailTokens as lados } from "./tokens";

// Estructura común de todos los mails: el nombre del instituto arriba, el
// contenido en una caja blanca y un pie. Los estilos van en línea y con
// `emailToken` (ver tokens.ts): los clientes de correo no cargan el CSS de la
// app. Sin la fuente Inter: muchos clientes no cargan fuentes externas.
const fuente = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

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
      <Body style={{ backgroundColor: token("colors.bg"), fontFamily: fuente, margin: 0 }}>
        <Container style={{ maxWidth: "560px", padding: lados("spacing.8", "spacing.4") }}>
          <Text
            style={{
              color: token("colors.heading"),
              fontSize: token("fontSizes.lg"),
              fontWeight: token("fontWeights.semibold"),
              margin: lados(0, 0, "spacing.4"),
            }}
          >
            Instituto Fibonacci
          </Text>
          <Section
            style={{
              backgroundColor: token("colors.white"),
              border: token("borders.base"),
              borderRadius: token("radii.lg"),
              padding: token("spacing.6"),
              color: token("colors.text"),
            }}
          >
            {children}
          </Section>
          <Hr style={{ borderColor: token("colors.border"), margin: lados("spacing.6", 0) }} />
          <Text style={{ color: token("colors.text"), fontSize: token("fontSizes.xs"), margin: 0 }}>
            Recibiste este mail porque usás fibonacci.com.ar. No respondas a esta dirección: nadie la lee.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
