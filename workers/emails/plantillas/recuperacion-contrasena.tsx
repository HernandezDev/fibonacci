import { Text } from "@react-email/components";

import { BloqueCodigo } from "../BloqueCodigo";
import { MailBase } from "../MailBase";

// "Olvidé mi contraseña": el código para elegir una nueva. También lo usa quien
// entró con Google y quiere sumar una contraseña.
export const asunto = "Tu código para cambiar la contraseña";

type Props = { codigo: string; minutos: number };

export default function RecuperacionContrasena({ codigo, minutos }: Props) {
  return (
    <MailBase vistaPrevia={`Tu código es ${codigo}`}>
      <Text style={{ margin: 0 }}>
        Para elegir una contraseña nueva, ingresá este código:
      </Text>
      <BloqueCodigo codigo={codigo} minutos={minutos} />
    </MailBase>
  );
}

// Solo para la vista previa: la app le pasa las props reales.
RecuperacionContrasena.PreviewProps = {
  codigo: "123456",
  minutos: 5,
} satisfies Props;
