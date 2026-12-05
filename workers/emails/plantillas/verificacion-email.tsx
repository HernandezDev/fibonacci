import { Text } from "@react-email/components";

import { BloqueCodigo } from "../BloqueCodigo";
import { MailBase } from "../MailBase";

// Al registrarse con email y contraseña: el código para confirmar el email.
export const asunto = "Tu código para confirmar el email";

type Props = { codigo: string; minutos: number };

export default function VerificacionEmail({ codigo, minutos }: Props) {
  return (
    <MailBase vistaPrevia={`Tu código es ${codigo}`}>
      <Text style={{ margin: 0 }}>
        Para terminar de crear tu cuenta, ingresá este código:
      </Text>
      <BloqueCodigo codigo={codigo} minutos={minutos} />
    </MailBase>
  );
}

// Solo para la vista previa: la app le pasa las props reales.
VerificacionEmail.PreviewProps = {
  codigo: "123456",
  minutos: 5,
} satisfies Props;
