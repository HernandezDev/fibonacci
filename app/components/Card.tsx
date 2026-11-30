import type { ComponentProps, ReactNode } from "react";
import { css, cva, cx } from "styled-system/css";
import { hstack, vstack } from "styled-system/patterns";
import type { RecipeVariantProps } from "styled-system/types";

import { useLocale } from "~/lib/locale";

// Card: solo la cáscara (superficie, padding y apilado vertical). El contenido
// lo arma quien la usa con `children`, en el orden que quiera; para lo que
// tiene lógica o se repite están las piezas de abajo (`CardHorario`,
// `CardAcciones`), todas opcionales. Títulos y textos van con los `textStyles`
// (`titulo`, `detalle`) de `panda.config.ts`.
// Sigue el patrón de `Button`: la receta no se exporta y los estilos de afuera
// entran solo por `className`.
const card = cva({
  base: { p: "4", rounded: "lg" },
  variants: {
    tipo: {
      // Turno libre: se puede tocar para reservar.
      turno: {
        layerStyle: "superficie.elevada",
        transitionProperty: "box-shadow",
        transitionDuration: "150ms",
        _hover: { boxShadow: "md" },
      },
      // Clase tomada o pasada: solo informa.
      clase: { layerStyle: "superficie.apagada" },
      // Contenido fijo de una pantalla (por ejemplo, el login): elevada pero
      // sin reaccionar al mouse, porque la card en sí no se toca.
      panel: { layerStyle: "superficie.elevada" },
    },
  },
  defaultVariants: { tipo: "turno" },
});

type CardProps = Omit<ComponentProps<"article">, "className"> &
  RecipeVariantProps<typeof card> & {
    className?: string;
    children: ReactNode;
  };

// La receta no define `display`: el `article` lo decide quien lo usa con
// `className`. El apilado va en un `div` interno con `vstack`.
export function Card({ tipo, className, children, ...props }: CardProps) {
  return (
    <article className={cx(card({ tipo }), className)} {...props}>
      <div className={vstack({ gap: "1", alignItems: "stretch" })}>
        {children}
      </div>
    </article>
  );
}

// Título de la card (por ejemplo, la materia). Por defecto `h3`; `nivel` cambia
// solo la etiqueta (por ejemplo, `h1` si la card es lo principal de la
// pantalla, como en el login), no el aspecto: ese lo da el `textStyle`, y se
// ajusta desde afuera con `className`.
export function CardTitulo({
  nivel = 3,
  className,
  children,
}: {
  nivel?: 1 | 2 | 3;
  className?: string;
  children: ReactNode;
}) {
  const Etiqueta = `h${nivel}` as const;
  return (
    <Etiqueta
      className={cx(css({ textStyle: "titulo", color: "heading" }), className)}
    >
      {children}
    </Etiqueta>
  );
}

// Horario de un turno o una clase, con `useLocale()` (`app/lib/locale.tsx`):
// español, formato de hora según el Perfil, el país o el navegador, y en la
// zona del Perfil (la del navegador si no tiene). Por eso solo funciona dentro
// de las rutas SPA; la cáscara no depende de esto.
export function CardHorario({
  inicia,
  termina,
}: {
  inicia: Date;
  termina: Date;
}) {
  const { fecha, hora } = useLocale();
  return (
    <p
      className={css({
        textStyle: "detalle",
        fontVariantNumeric: "tabular-nums",
      })}
    >
      <time dateTime={inicia.toISOString()}>
        {fecha.format(inicia)}, {hora.format(inicia)} a {hora.format(termina)}
      </time>
    </p>
  );
}

// Fila de botones al pie de la card (por ejemplo, Reservar).
export function CardAcciones({ children }: { children: ReactNode }) {
  return (
    <div className={hstack({ gap: "2", mt: "3", justify: "flex-end" })}>
      {children}
    </div>
  );
}
