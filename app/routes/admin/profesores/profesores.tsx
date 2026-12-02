import type { InferRequestType } from "hono/client";
import { data, useSearchParams } from "react-router";
import { css } from "styled-system/css";
import { hstack, vstack } from "styled-system/patterns";

import { Avatar } from "~/components/Avatar";
import { Card, CardTitulo } from "~/components/Card";
import { api, controlarAcceso, mensajeDeError } from "~/lib/api";

import type { Route } from "./+types/profesores";
import { CampoSelect } from "./components/Campo";
import { MateriaHabilitada } from "./components/MateriaHabilitada";

export function meta() {
  return [{ title: "Profesores — Instituto Fibonacci" }];
}

type HabilitarRequest = InferRequestType<
  typeof api.profesores.materias.$post
>["json"];

// El profesor elegido va en la URL (`?profesor=<id>`): se comparte y sobrevive
// a una recarga. Se piden en paralelo los profesores y, si hay uno elegido, el
// catálogo con lo que puede dar. La API decide el acceso (`controlarAcceso`).
export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const profesorId = new URL(request.url).searchParams.get("profesor") ?? "";
  const [resProfesores, resMaterias] = await Promise.all([
    api.profesores.$get(),
    profesorId
      ? api.profesores[":id"].materias.$get({ param: { id: profesorId } })
      : null,
  ]);

  controlarAcceso(resProfesores);
  if (!resProfesores.ok) {
    throw data("No se pudieron cargar los profesores", {
      status: resProfesores.status,
    });
  }
  const profesores = await resProfesores.json();

  if (!resMaterias) return { profesores, profesorId, materias: null, error: null };
  controlarAcceso(resMaterias);
  if (!resMaterias.ok) {
    return { profesores, profesorId, materias: null, error: await mensajeDeError(resMaterias) };
  }
  return { profesores, profesorId, materias: await resMaterias.json(), error: null };
}

// Habilitar o deshabilitar una materia. La envía cada casilla con su
// `useFetcher` (`MateriaHabilitada`); después React Router vuelve a correr el
// loader y la casilla muestra lo que quedó guardado.
export async function clientAction({ request }: Route.ClientActionArgs) {
  const json: HabilitarRequest = await request.json();
  const res = await api.profesores.materias.$post({ json });
  controlarAcceso(res);
  if (!res.ok) return { error: await mensajeDeError(res) };
  return { guardado: await res.json() };
}

export default function Profesores({ loaderData }: Route.ComponentProps) {
  const { profesores, profesorId, materias, error } = loaderData;
  const [, setParams] = useSearchParams();
  const elegido = profesores.find((p) => p.id === profesorId);

  function elegir(id: string) {
    setParams(id ? { profesor: id } : {}, { replace: true, preventScrollReset: true });
  }

  return (
    <main className={css({ maxW: "960px", mx: "auto", px: "6", py: "16" })}>
      <h1 className={css({ fontSize: { base: "2xl", md: "3xl" }, fontWeight: "bold", color: "heading" })}>
        Profesores y materias
      </h1>

      {profesores.length === 0 ? (
        // Un usuario pasa a profesor cuando el admin le cambia el rol.
        <p className={css({ mt: "6" })}>Todavía no hay profesores.</p>
      ) : (
        <>
          <CampoSelect
            etiqueta="Profesor"
            value={elegido ? profesorId : ""}
            onChange={(e) => elegir(e.target.value)}
            className={css({ mt: "6", maxW: "sm" })}
          >
            <option value="" disabled>
              Elegí un profesor
            </option>
            {profesores.map((p) => (
              <option key={p.id} value={p.id}>
                {p.suspendido ? `${p.nombre} (suspendido)` : p.nombre}
              </option>
            ))}
          </CampoSelect>

          {profesorId && !elegido && (
            <p role="alert" className={css({ mt: "6" })}>
              No se encontró ese profesor.
            </p>
          )}

          {elegido && (
            <Card tipo="panel" className={css({ mt: "6" })}>
              <div className={hstack({ gap: "3" })}>
                <Avatar src={elegido.imagen} tamaño="grande" />
                <div>
                  <CardTitulo nivel={2}>{elegido.nombre}</CardTitulo>
                  <p className={css({ textStyle: "detalle" })}>
                    {elegido.email}
                    {elegido.suspendido && " · suspendido"}
                  </p>
                </div>
              </div>

              {error ? (
                <p role="alert" className={css({ mt: "4", color: "danger" })}>
                  {error}
                </p>
              ) : materias && materias.length === 0 ? (
                <p className={css({ mt: "4" })}>Todavía no hay materias en el catálogo.</p>
              ) : (
                materias && (
                  <fieldset className={css({ mt: "4" })}>
                    <legend className={css({ textStyle: "titulo", color: "heading" })}>
                      Materias que puede dar
                    </legend>
                    <ul className={vstack({ mt: "2", gap: "2", alignItems: "stretch" })}>
                      {materias.map((m) => (
                        <li key={m.id}>
                          <MateriaHabilitada profesorId={elegido.id} materia={m} />
                        </li>
                      ))}
                    </ul>
                  </fieldset>
                )
              )}
            </Card>
          )}
        </>
      )}
    </main>
  );
}
