import { Text } from "@react-email/components";

import { emailToken as token, emailTokens as lados } from "./tokens";

// El código de un mail (verificar el email, recuperar la contraseña) y cuándo
// vence. Va fuera de `plantillas/` porque no es un mail: la vista previa lo
// listaría.
type Props = { codigo: string; minutos: number };

export function BloqueCodigo({ codigo, minutos }: Props) {
  return (
    <>
      <Text
        style={{
          color: token("colors.heading"),
          fontSize: token("fontSizes.3xl"),
          lineHeight: token("lineHeights.tight"),
          fontWeight: token("fontWeights.semibold"),
          letterSpacing: token("letterSpacings.otp"),
          margin: lados("spacing.4", 0),
        }}
      >
        {codigo}
      </Text>
      <Text style={{ margin: 0 }}>
        Vence en {minutos} minutos. Si no lo pediste, ignorá este mail: nadie
        puede entrar a tu cuenta sin el código.
      </Text>
    </>
  );
}
