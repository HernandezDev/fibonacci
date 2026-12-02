import type { ComponentProps } from "react";
import { Link } from "react-router";
import { cva, cx } from "styled-system/css";
import type { RecipeVariantProps } from "styled-system/types";

// La receta no se exporta: se aplica solo a través de los componentes, para que
// cada uso renderice el elemento correcto (<button> para acciones, <Link> para
// navegar).
// No define `display`: cada lugar de uso lo decide con `className` (por
// ejemplo, oculto en móvil y `inline-flex` desde `md`).
// `cx` solo une clases y no resuelve conflictos: la receta no debe definir
// propiedades que quien la usa vaya a cambiar. Si hace falta, sumar una variante.
const button = cva({
  base: {
    alignItems: "center",
    justifyContent: "center",
    px: "6",
    py: "2.5",
    rounded: "lg",
    shadow: "md",
    transitionProperty: "colors",
    transitionDuration: "150ms",
    _disabled: { opacity: 0.5, cursor: "default", shadow: "none" },
  },

  variants: {
    variant: {
      primary: {
        bg: "primary",
        color: "primary.text",
        "&:hover:not(:disabled)": { bg: "primary/90" },
      },
      secondary: {
        bg: "secondary",
        color: "secondary.text",
        "&:hover:not(:disabled)": { bg: "secondary/90" },
      },
      // Botón de solo ícono (menú, cerrar): sin fondo ni sombra, padding chico
      // y un fondo suave al pasar el mouse. Usa las MISMAS propiedades que
      // `base` (px, py, rounded, shadow) para que la variante las reemplace.
      icon: {
        px: "2",
        py: "2",
        rounded: "md",
        shadow: "none",
        bg: "transparent",
        color: "inherit",
        cursor: "pointer",
        "&:hover:not(:disabled)": { bg: "bg.muted" },
      },
    },
  },
  defaultVariants: { variant: "primary" },
});

type Variants = RecipeVariantProps<typeof button>;

// `className` se genera donde se usa, con `css({ ... })`, que Panda extrae ahí
// mismo. Nunca se pasa un objeto de estilos a través del componente.
type Extra = Variants & { className?: string };

type ButtonProps = Omit<ComponentProps<"button">, "className"> & Extra;

export function Button({ variant, className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cx(button({ variant }), className)}
      {...props}
    />
  );
}

// Link acepta `className` como función; acá solo un string.
type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> & Extra;

export function ButtonLink({ variant, className, ...props }: ButtonLinkProps) {
  return <Link className={cx(button({ variant }), className)} {...props} />;
}