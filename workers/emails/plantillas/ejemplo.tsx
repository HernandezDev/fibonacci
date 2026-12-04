import { Text } from "@react-email/components";

import { MailBase } from "../MailBase";

// EJEMPLO: muestra la forma de una plantilla para `npm run email:dev`. Se
// borra cuando llegue la primera plantilla real (el código OTP).
type Props = { nombre: string; codigo: string };

export default function Ejemplo({ nombre, codigo }: Props) {
  return (
    <MailBase vistaPrevia={`Tu código es ${codigo}`}>
      <Text>Hola, {nombre}: tu código es {codigo}.</Text>
    </MailBase>
  );
}

// Solo para la vista previa: la app le pasa las props reales.
Ejemplo.PreviewProps = { nombre: "Ana", codigo: "123456" } satisfies Props;
