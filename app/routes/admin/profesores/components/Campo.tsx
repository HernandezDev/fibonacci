import { useId, type ComponentProps, type ReactNode } from "react";
import { cx, sva } from "styled-system/css";

// Campo de formulario: etiqueta, control y error. Lo común a todos los campos
// (la etiqueta asociada al control, el error enlazado con `aria-describedby`,
// el foco y el estado deshabilitado) está en la base de la receta; cada tipo
// suma lo suyo en una variante, sin deshacer nada de la base:
// - `caja` (select, y más adelante input de texto): etiqueta arriba y el
//   control en una caja con borde.
// - `casilla`: el cuadradito y la etiqueta en la misma fila, sin caja.
// Un componente por elemento sobre la misma receta, como `Button` y
// `ButtonLink`. Por ahora solo lo usa esta vista; cuando lo use otra, se mueve
// a `app/components/`.
const campo = sva({
  slots: ["raiz", "etiqueta", "control", "error"],
  base: {
    raiz: { display: "flex", gap: "1" },
    etiqueta: { textStyle: "detalle", color: "heading", _disabled: { opacity: 0.5 } },
    control: {
      _focusVisible: { outline: "2px solid", outlineColor: "primary", outlineOffset: "2px" },
      _disabled: { opacity: 0.5 },
    },
    error: { textStyle: "detalle", color: "danger" },
  },
  variants: {
    tipo: {
      caja: {
        raiz: { flexDirection: "column" },
        control: {
          w: "full",
          px: "4",
          py: "2.5",
          rounded: "lg",
          borderWidth: "1px",
          borderColor: "border",
          bg: "bg",
          _invalid: { borderColor: "danger" },
        },
      },
      casilla: {
        raiz: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: "2" },
        etiqueta: { cursor: "pointer", _disabled: { cursor: "default" } },
        control: {
          w: "4",
          h: "4",
          accentColor: "primary",
          cursor: "pointer",
          _disabled: { cursor: "default" },
          _invalid: { outline: "2px solid", outlineColor: "danger", outlineOffset: "2px" },
        },
        // El error ocupa su propia fila, debajo de la casilla y su etiqueta.
        error: { w: "full" },
      },
    },
  },
});

// Lo que tienen todos los campos. La etiqueta es obligatoria: un campo sin
// etiqueta no se puede usar con lector de pantalla.
type Comunes = { etiqueta: ReactNode; error?: string; className?: string };

// Ids del control y de su error, y los atributos que los conectan.
function useIds(id: string | undefined, error: string | undefined) {
  const generado = useId();
  const idControl = id ?? generado;
  const idError = `${idControl}-error`;
  return {
    idControl,
    idError,
    aria: {
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? idError : undefined,
    },
  };
}

export function CampoSelect({
  etiqueta,
  error,
  className,
  id,
  children,
  ...props
}: Comunes & Omit<ComponentProps<"select">, "className">) {
  const { idControl, idError, aria } = useIds(id, error);
  const c = campo({ tipo: "caja" });
  return (
    <div className={cx(c.raiz, className)}>
      <label htmlFor={idControl} data-disabled={props.disabled || undefined} className={c.etiqueta}>
        {etiqueta}
      </label>
      <select id={idControl} {...aria} className={c.control} {...props}>
        {children}
      </select>
      {error && (
        <p id={idError} role="alert" className={c.error}>
          {error}
        </p>
      )}
    </div>
  );
}

export function CampoCasilla({
  etiqueta,
  error,
  className,
  id,
  ...props
}: Comunes & Omit<ComponentProps<"input">, "className" | "type">) {
  const { idControl, idError, aria } = useIds(id, error);
  const c = campo({ tipo: "casilla" });
  return (
    <div className={cx(c.raiz, className)}>
      <input type="checkbox" id={idControl} {...aria} className={c.control} {...props} />
      <label htmlFor={idControl} data-disabled={props.disabled || undefined} className={c.etiqueta}>
        {etiqueta}
      </label>
      {error && (
        <p id={idError} role="alert" className={c.error}>
          {error}
        </p>
      )}
    </div>
  );
}
