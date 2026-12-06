import { MinusIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import { useFetcher } from "react-router";
import { css } from "styled-system/css";
import { hstack } from "styled-system/patterns";

import { Button } from "~/components/Button";
import { CampoTexto } from "~/components/Campo";
import { MensajeDeError } from "~/components/MensajeDeError";
import { formatearPrecio } from "~/lib/precios";

import type { clientAction } from "../materias";

type MiMateria = {
  id: string;
  nombre: string;
  precioPorBloque: number | null;
  enCatalogo: boolean;
};

// Una materia con su botón de ícono, como `FilaMateria` del admin: `ofrecer`
// (de las que no ofrece, con +) o `quitar` (de las que ofrece, con −). Guarda
// en el momento con su propio `useFetcher`, así cada fila tiene su estado y su
// error. Si sale bien, React Router vuelve a correr el loader y la materia pasa
// a la otra lista.
// Para ofrecerla hace falta un precio: la fila trae un campo, ya cargado con el
// último precio si lo tuvo, y lo manda en el mismo pedido (la validación del
// navegador lo pide si falta). Quitarla no lo necesita (`formNoValidate`).
export function FilaMiMateria({
  materia,
  accion,
}: {
  materia: MiMateria;
  accion: "ofrecer" | "quitar";
}) {
  const fetcher = useFetcher<typeof clientAction>();
  const guardando = fetcher.state !== "idle";
  const error =
    !guardando && fetcher.data && "error" in fetcher.data
      ? fetcher.data.error
      : undefined;
  const ofrecer = accion === "ofrecer";
  const Icono = ofrecer ? PlusIcon : MinusIcon;
  // Nombra la materia: "Ofrecer" a secas, repetido en cada fila, no se
  // distingue con un lector de pantalla.
  const etiqueta = `${ofrecer ? "Ofrecer" : "Dejar de ofrecer"} ${materia.nombre}`;

  return (
    <fetcher.Form method="post">
      <input type="hidden" name="id" value={materia.id} />
      {/* Alineada arriba (`start`) y no al centro: cuando aparece el mensaje
          debajo del precio, la fila crece hacia abajo y el nombre, el campo y
          el botón no se mueven. El nombre ocupa el alto del botón (44 px) y se
          centra adentro, así sin mensaje se ve igual que centrada. */}
      <div className={hstack({ justify: "space-between", gap: "3", alignItems: "start" })}>
        <span className={css({ flex: "1", minH: "11", display: "flex", alignItems: "center" })}>
          <span>
            {materia.nombre}
            {!ofrecer && materia.precioPorBloque !== null && (
              <span className={css({ ml: "2", textStyle: "detalle" })}>
                {formatearPrecio(materia.precioPorBloque)}
              </span>
            )}
            {!materia.enCatalogo && (
              <span className={css({ ml: "2", textStyle: "detalle" })}>
                pausada por el instituto
              </span>
            )}
          </span>
        </span>
        {ofrecer && (
          <CampoTexto
            etiqueta={
              <span className={css({ srOnly: true })}>
                Precio por turno de {materia.nombre}, en pesos
              </span>
            }
            name="precio"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            required
            mensajeInvalido="Poné un precio válido"
            placeholder="Precio"
            defaultValue={materia.precioPorBloque ?? undefined}
            disabled={guardando || !materia.enCatalogo}
            // 7rem para el campo y su mensaje, que se parte en renglones debajo.
            className={css({ w: "28" })}
          />
        )}
        <Button
          type="submit"
          name="intent"
          value={ofrecer ? "activar" : "desactivar"}
          variant="icon"
          aria-label={etiqueta}
          title={etiqueta}
          formNoValidate={!ofrecer}
          disabled={guardando || (ofrecer && !materia.enCatalogo)}
          // 44 px, como en `FilaMateria`: el mínimo cómodo para tocar.
          className={css({ display: "inline-flex", minW: "11", minH: "11" })}
        >
          <Icono size={20} weight="bold" aria-hidden="true" />
        </Button>
      </div>
      {error && (
        <MensajeDeError className={css({ mt: "1" })}>{error}</MensajeDeError>
      )}
    </fetcher.Form>
  );
}
