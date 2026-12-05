import {
  EyeIcon,
  EyeSlashIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/ssr";
import {
  useId,
  useState,
  type ComponentProps,
  type DOMAttributes,
  type ReactNode,
} from "react";
import { css, cx, sva } from "styled-system/css";

import { Button } from "./Button";

// Campo de formulario: etiqueta, control y error. Lo común a todos los campos
// (la etiqueta asociada al control, el error enlazado con `aria-describedby`,
// el foco y el estado deshabilitado) está en la base de la receta; cada tipo
// suma lo suyo en una variante, sin deshacer nada de la base. Hoy hay una:
// - `caja` (select e input de texto): etiqueta arriba y el control en una caja
//   con borde.
// Un tipo de control sin caja (por ejemplo, una casilla en línea) sería otra
// variante. Un componente por elemento sobre la misma receta, como `Button` y
// `ButtonLink`. Lo usan el panel de profesores y las pantallas de acceso.
// La validación es la nativa del navegador (`required`, `type="email"`,
// `minLength`, `pattern`), pero su mensaje se muestra acá, debajo del campo y
// con el estilo de los errores, en vez del globo del navegador (ver `useCampo`).
const campo = sva({
  slots: ["raiz", "etiqueta", "control", "error"],
  base: {
    raiz: { display: "flex", gap: "1" },
    etiqueta: { textStyle: "detalle", color: "heading", _disabled: { opacity: 0.5 } },
    control: {
      _focusVisible: { outline: "2px solid", outlineColor: "primary", outlineOffset: "2px" },
      _disabled: { opacity: 0.5 },
    },
    error: {
      display: "flex",
      alignItems: "flex-start",
      gap: "1.5",
      textStyle: "detalle",
      color: "danger",
    },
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
          // un mensaje). No `_invalid`: en Panda incluye `:invalid`, y un campo
          // `required` vacío ya es `:invalid` antes de escribir nada.
          "&[aria-invalid=true]": { borderColor: "danger" },
          // Autocompletado: Chrome pinta el fondo de azul y Firefox de
          // amarillo, con `!important`, así que `bg` no alcanza. Una sombra
          // interior del color de la caja lo tapa, y el texto vuelve al suyo.
          // `filter: none` por las versiones de Firefox que lo tiñen con un
          // filtro. `:-webkit-autofill` es el nombre que usa Safari.
          "&:is(:autofill, :-webkit-autofill)": {
            boxShadow: "inset 0 0 0 1000px token(colors.bg)",
            WebkitTextFillColor: "token(colors.text)",
            caretColor: "token(colors.text)",
            filter: "none",
          },
        },
      },
    },
  },
  defaultVariants: { tipo: "caja" },
});

// Lo que tienen todos los campos. La etiqueta es obligatoria: un campo sin
// etiqueta no se puede usar con lector de pantalla. `error` es un error que
// llega de afuera (por ejemplo, de la API); tiene prioridad sobre el del
// navegador.
type Comunes = { etiqueta: ReactNode; error?: string; className?: string };

type Control = HTMLInputElement | HTMLSelectElement;
type Eventos<E extends Control> = Pick<
  DOMAttributes<E>,
  "onInvalid" | "onInput" | "onBlur"
>;
// El evento que recibe cada manejador.
type Evento<E extends Control, K extends keyof Eventos<E>> = Parameters<
  NonNullable<Eventos<E>[K]>
>[0];

// Ids del control y de su mensaje, los atributos que los conectan y los
// eventos de la validación. Los eventos que pase quien usa el campo se llaman
// después de los propios.
// - `invalid`: el navegador lo dispara al enviar el formulario con este campo
//   inválido. `preventDefault()` saca su globo, pero el formulario sigue sin
//   enviarse; se muestra su mismo texto (`validationMessage`, en el idioma del
//   navegador: "Faltan 3 caracteres..." y similares). Sin el globo, algunos
//   navegadores no llevan el foco al campo: se lleva al primero inválido.
// - `input`: al escribir se borra el mensaje.
// - `blur`: si ya había fallado, al salir se vuelve a revisar.
function useCampo<E extends Control>(
  id: string | undefined,
  error: string | undefined,
  eventos: Eventos<E>,
) {
  const generado = useId();
  const idControl = id ?? generado;
  const idError = `${idControl}-error`;
  const [nativo, setNativo] = useState("");
  const [revisar, setRevisar] = useState(false);
  const mensaje = error || nativo;

  return {
    idControl,
    idError,
    mensaje,
    control: {
      id: idControl,
      "aria-invalid": mensaje ? true : undefined,
      "aria-describedby": mensaje ? idError : undefined,
      onInvalid(e: Evento<E, "onInvalid">) {
        e.preventDefault();
        const control = e.currentTarget;
        setNativo(control.validationMessage);
        setRevisar(true);
        const primero = Array.from(control.form?.elements ?? []).find(
          (el) => "validity" in el && !(el as Control).validity.valid,
        );
        if (primero === control) control.focus();
        eventos.onInvalid?.(e);
      },
      onInput(e: Evento<E, "onInput">) {
        setNativo("");
        eventos.onInput?.(e);
      },
      onBlur(e: Evento<E, "onBlur">) {
        if (revisar) setNativo(e.currentTarget.validationMessage);
        eventos.onBlur?.(e);
      },
    },
  };
}

// El mensaje de error debajo del campo, con su ícono.
function Mensaje({ id, clase, texto }: { id: string; clase: string; texto: string }) {
  return (
    <p id={id} role="alert" className={clase}>
      <WarningCircleIcon
        aria-hidden
        size={16}
        weight="bold"
        className={css({ flexShrink: 0, mt: "0.5" })}
      />
      {texto}
    </p>
  );
}

export function CampoSelect({
  etiqueta,
  error,
  className,
  id,
  children,
  onInvalid,
  onInput,
  onBlur,
  ...props
}: Comunes & Omit<ComponentProps<"select">, "className">) {
  const { idError, mensaje, control } = useCampo<HTMLSelectElement>(id, error, {
    onInvalid,
    onInput,
    onBlur,
  });
  const c = campo({ tipo: "caja" });
  return (
    <div className={cx(c.raiz, className)}>
      <label htmlFor={control.id} data-disabled={props.disabled || undefined} className={c.etiqueta}>
        {etiqueta}
      </label>
      <select {...control} className={c.control} {...props}>
        {children}
      </select>
      {mensaje && <Mensaje id={idError} clase={c.error} texto={mensaje} />}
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
  onInvalid,
  onInput,
  onBlur,
  ...props
}: Comunes & Omit<ComponentProps<"input">, "className">) {
  const { idError, mensaje, control } = useCampo<HTMLInputElement>(id, error, {
    onInvalid,
    onInput,
    onBlur,
  });
  const c = campo({ tipo: "caja" });
  return (
    <div className={cx(c.raiz, className)}>
      <label htmlFor={control.id} data-disabled={props.disabled || undefined} className={c.etiqueta}>
        {etiqueta}
      </label>
      <input {...control} className={c.control} {...props} />
      {mensaje && <Mensaje id={idError} clase={c.error} texto={mensaje} />}
    </div>
  );
}

// Contraseña con un botón para mostrarla u ocultarla (el ojo). El botón
// cambia el `type` entre `password` y `text`; `aria-pressed` y la etiqueta
// dicen el estado a los lectores de pantalla. No envía el formulario (`Button`
// es `type="button"`).
export function CampoContrasena({
  etiqueta,
  error,
  className,
  id,
  onInvalid,
  onInput,
  onBlur,
  ...props
}: Comunes & Omit<ComponentProps<"input">, "className" | "type">) {
  const { idError, mensaje, control } = useCampo<HTMLInputElement>(id, error, {
    onInvalid,
    onInput,
    onBlur,
  });
  const [visible, setVisible] = useState(false);
  const c = campo({ tipo: "caja" });
  const accion = visible ? "Ocultar contraseña" : "Mostrar contraseña";
  return (
    <div className={cx(c.raiz, className)}>
      <label htmlFor={control.id} data-disabled={props.disabled || undefined} className={c.etiqueta}>
        {etiqueta}
      </label>
      <div className={css({ position: "relative" })}>
        <input
          {...control}
          type={visible ? "text" : "password"}
          // Lugar a la derecha para el botón.
          className={cx(c.control, css({ pr: "12" }))}
          {...props}
        />
        <Button
          variant="icon"
          aria-label={accion}
          aria-pressed={visible}
          title={accion}
          onClick={() => setVisible((v) => !v)}
          disabled={props.disabled}
          className={css({
            display: "inline-flex",
            position: "absolute",
            right: "1",
            top: "50%",
            transform: "translateY(-50%)",
          })}
        >
          {visible ? <EyeSlashIcon size={20} aria-hidden /> : <EyeIcon size={20} aria-hidden />}
        </Button>
      </div>
      {mensaje && <Mensaje id={idError} clase={c.error} texto={mensaje} />}
    </div>
  );
}
