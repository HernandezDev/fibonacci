import { useId, type ComponentProps, type ReactNode } from "react";
import { cx, sva } from "styled-system/css";

// Campo de formulario: etiqueta, control y error. Lo común a todos los campos
// (la etiqueta asociada al control, el error enlazado con `aria-describedby`,
// el foco y el estado deshabilitado) está en la base de la receta; cada tipo
// suma lo suyo en una variante, sin deshacer nada de la base. Hoy hay una:
// - `caja` (select e input de texto): etiqueta arriba y el control en una caja
//   con borde.
// Un tipo de control sin caja (por ejemplo, una casilla en línea) sería otra
// variante. Un componente por elemento sobre la misma receta, como `Button` y
// `ButtonLink`. Lo usan el panel de profesores y las pantallas de acceso.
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
          // Rojo solo con un error real (`aria-invalid`, que se pone si hay
          // `error`). No `_invalid`: en Panda incluye `:invalid`, y un campo
          // `required` vacío ya es `:invalid` antes de escribir nada.
          "&[aria-invalid=true]": { borderColor: "danger" },
        },
      },
    },
  },
  defaultVariants: { tipo: "caja" },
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

// `ref` pasa con el resto de las props (React 19): sirve para leer o cambiar
// el valor de un campo no controlado.
export function CampoTexto({
  etiqueta,
  error,
  className,
  id,
  ...props
}: Comunes & Omit<ComponentProps<"input">, "className">) {
  const { idControl, idError, aria } = useIds(id, error);
  const c = campo({ tipo: "caja" });
  return (
    <div className={cx(c.raiz, className)}>
      <label htmlFor={idControl} data-disabled={props.disabled || undefined} className={c.etiqueta}>
        {etiqueta}
      </label>
      <input id={idControl} {...aria} className={c.control} {...props} />
      {error && (
        <p id={idError} role="alert" className={c.error}>
          {error}
        </p>
      )}
    </div>
  );
}
