import { Text } from "@react-email/components";

import { MailBase } from "../MailBase";
import { emailToken as token, emailTokens as lados } from "../tokens";

// Para qué es el código. Son los tipos de OTP de Better Auth que la app usa:
// verificar el email al registrarse y recuperar la contraseña.
export type TipoDeCodigo = "email-verification" | "forget-password";

const TEXTOS = {
  "email-verification": {
    asunto: "Tu código para confirmar el email",
    motivo: "Para terminar de crear tu cuenta, ingresá este código:",
  },
  "forget-password": {
    asunto: "Tu código para cambiar la contraseña",
    motivo: "Para elegir una contraseña nueva, ingresá este código:",
  },
} satisfies Record<TipoDeCodigo, { asunto: string; motivo: string }>;

export const asuntoDelCodigo = (tipo: TipoDeCodigo) => TEXTOS[tipo].asunto;

type Props = { tipo: TipoDeCodigo; codigo: string; minutos: number };

export default function Codigo({ tipo, codigo, minutos }: Props) {
  return (
    <MailBase vistaPrevia={`Tu código es ${codigo}`}>
      <Text style={{ margin: 0 }}>{TEXTOS[tipo].motivo}</Text>
      <Text
        style={{
          color: token("colors.heading"),
          fontSize: token("fontSizes.3xl"),
          fontWeight: 600,
          letterSpacing: "0.2em",
          margin: lados("spacing.4", 0),
        }}
      >
        {codigo}
      </Text>
      <Text style={{ margin: 0 }}>
        Vence en {minutos} minutos. Si no lo pediste, ignorá este mail: nadie
        puede entrar a tu cuenta sin el código.
      </Text>
    </MailBase>
  );
}

// Solo para la vista previa: la app le pasa las props reales.
Codigo.PreviewProps = {
  tipo: "email-verification",
  codigo: "123456",
  minutos: 5,
} satisfies Props;
