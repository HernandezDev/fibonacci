import type { InferRequestType } from "hono/client";
import { useFetcher } from "react-router";
import { css } from "styled-system/css";

import type { api } from "~/lib/api";

import type { clientAction } from "../profesores";
import { CampoCasilla } from "./Campo";

type HabilitarRequest = InferRequestType<
  typeof api.profesores.materias.$post
>["json"];

type Materia = { id: string; nombre: string; activa: boolean; habilitada: boolean };

// Lo que se está enviando, para mostrarlo antes de que responda la API.
// `fetcher.json` llega como JSON genérico: se mira que tenga la forma esperada.
function habilitadoEnviado(json: unknown): boolean | undefined {
  if (typeof json === "object" && json !== null && "habilitado" in json) {
    return json.habilitado === true;
  }
  return undefined;
}

// Una materia del catálogo con su casilla: tildarla guarda en el momento (un
// pedido por casilla, con su propio `useFetcher`, así cada fila tiene su
// estado y su error). Mientras guarda, la casilla ya muestra el valor nuevo y
// queda deshabilitada; si falla, vuelve sola al valor de la API (el loader no
// cambió) y muestra el error.
export function MateriaHabilitada({
  profesorId,
  materia,
}: {
  profesorId: string;
  materia: Materia;
}) {
  const fetcher = useFetcher<typeof clientAction>();
  const guardando = fetcher.state !== "idle";
  const enviado = habilitadoEnviado(fetcher.json);
  const habilitada = guardando && enviado !== undefined ? enviado : materia.habilitada;
  const error =
    !guardando && fetcher.data && "error" in fetcher.data ? fetcher.data.error : undefined;

  return (
    <CampoCasilla
      etiqueta={
        <>
          {materia.nombre}
          {!materia.activa && (
            <span className={css({ ml: "2", color: "text" })}>inactiva</span>
          )}
        </>
      }
      checked={habilitada}
      disabled={guardando}
      error={error}
      onChange={(e) => {
        const json: HabilitarRequest = {
          profesorId,
          materiaId: materia.id,
          habilitado: e.currentTarget.checked,
        };
        fetcher.submit(json, { method: "post", encType: "application/json" });
      }}
    />
  );
}
