import { UserIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { css, cva, cx } from "styled-system/css";
import { circle } from "styled-system/patterns";
import type { RecipeVariantProps } from "styled-system/types";

type AvatarProps = RecipeVariantProps<typeof tamaño> & {
  // URL de la foto que da Google, o `null` si no hay.
  src: string | null;
  className?: string;
};

// El tamaño es una variante y no un `className`: `cx` no resuelve conflictos,
// así que un `size` de afuera competiría con el de acá.
const tamaño = cva({
  variants: {
    tamaño: {
      chico: { w: "10", h: "10" },
      grande: { w: "16", h: "16" },
    },
  },
  defaultVariants: { tamaño: "grande" },
});

const ICONO = { chico: 24, grande: 32 };

const redondel = circle({
  overflow: "hidden",
  bg: "bg.muted",
  color: "text",
  flexShrink: "0",
});

// Foto de perfil en un círculo. Sin foto, o si no carga (las URLs de Google
// pueden vencer), muestra el ícono de usuario.
export function Avatar({ src, tamaño: t = "grande", className }: AvatarProps) {
  const [fallo, setFallo] = useState(false);

  return (
    <span className={cx(redondel, tamaño({ tamaño: t }), className)}>
      {src && !fallo ? (
        <img
          src={src}
          alt=""
          // Google responde 403 a algunas fotos si el pedido lleva Referer.
          referrerPolicy="no-referrer"
          onError={() => setFallo(true)}
          className={css({ w: "full", h: "full", objectFit: "cover" })}
        />
      ) : (
        <UserIcon aria-hidden="true" size={ICONO[t]} />
      )}
    </span>
  );
}
