import { Text } from "@react-email/components";

import { MailBase } from "../MailBase";

export default function Base() {
  return (
    <MailBase vistaPrevia="Tu código de verificación">
      <Text>Ejemplo de contenido: tu código es 123456.</Text>
    </MailBase>
  );
}
