import { WarningCircleIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { css, cx } from "styled-system/css";

// Un mensaje de error en rojo, con su ícono: el de un campo (lo usa `Campo`,
// con `id` para enlazarlo con `aria-describedby`) o el de un formulario entero
// (por ejemplo, el que devuelve la API). `role="alert"`: el lector de pantalla
// lo lee apenas aparece. El ícono es solo visual.
type Props = { id?: string; className?: string; children: ReactNode };

export function MensajeDeError({ id, className, children }: Props) {
  return (
    <p
      id={id}
      role="alert"
      className={cx(
        css({
          display: "flex",
          alignItems: "flex-start",
          gap: "1.5",
          textStyle: "detalle",
          color: "danger",
        }),
        className,
      )}
    >
      <WarningCircleIcon
        aria-hidden
        size={16}
        weight="bold"
        className={css({ flexShrink: 0, mt: "0.5" })}
      />
      {children}
    </p>
  );
}
