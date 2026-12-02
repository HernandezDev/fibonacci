import { PlusIcon, XIcon } from "@phosphor-icons/react/ssr";
import type { InferRequestType } from "hono/client";
import type { ReactNode } from "react";
import { useFetcher } from "react-router";
import { css } from "styled-system/css";
import { hstack } from "styled-system/patterns";

import { Button } from "~/components/Button";
import type { api } from "~/lib/api";

import type { clientAction } from "../profesores";

type HabilitarRequest = InferRequestType<
  typeof api.profesores.materias.$post
>["json"];

// Una materia con su botón de ícono: `agregar` (de las disponibles) o `quitar`
// (de las que ya puede dar). Guarda en el momento con su propio `useFetcher`,
// así cada fila tiene su estado y su error. Si sale bien, React Router vuelve
// a correr el loader y la materia pasa a la otra lista; si falla, la fila se
// queda con el error.
export function FilaMateria({
  profesorId,
  materia,
  accion,
  children,
}: {
  profesorId: string;
  materia: { id: string; nombre: string };
  accion: "agregar" | "quitar";
  // Lo que va al lado del nombre (por ejemplo, "inactiva").
  children?: ReactNode;
}) {
  const fetcher = useFetcher<typeof clientAction>();
  const guardando = fetcher.state !== "idle";
  const error =
    !guardando && fetcher.data && "error" in fetcher.data ? fetcher.data.error : undefined;
  const agregar = accion === "agregar";
  const Icono = agregar ? PlusIcon : XIcon;
  // Nombra la materia: "Agregar" a secas, repetido en cada fila, no se
  // distingue con un lector de pantalla.
  const etiqueta = `${agregar ? "Agregar" : "Quitar"} ${materia.nombre}`;

  function enviar() {
    const json: HabilitarRequest = {
      profesorId,
      materiaId: materia.id,
      habilitado: agregar,
    };
    fetcher.submit(json, { method: "post", encType: "application/json" });
  }

  return (
    <div>
      <div className={hstack({ justify: "space-between", gap: "3" })}>
        <span>
          {materia.nombre}
          {children}
        </span>
        <Button
          variant="icon"
          aria-label={etiqueta}
          title={etiqueta}
          disabled={guardando}
          onClick={enviar}
          // 44 px: el mínimo cómodo para tocar con el dedo. Solo acá, para no
          // cambiar los otros botones de ícono (menú, cerrar el Drawer).
          className={css({ display: "inline-flex", minW: "11", minH: "11" })}
        >
          <Icono size={20} weight="bold" aria-hidden="true" />
        </Button>
      </div>
      {error && (
        <p role="alert" className={css({ textStyle: "detalle", color: "danger" })}>
          {error}
        </p>
      )}
    </div>
  );
}
