import type { InferRequestType } from "hono/client";
import { useEffect, useRef } from "react";
import { data, Link, useSearchParams } from "react-router";
import { css } from "styled-system/css";
import { grid, hstack, vstack } from "styled-system/patterns";

import { Avatar } from "~/components/Avatar";
import { Card, CardTitulo } from "~/components/Card";
import { api, controlarAcceso, mensajeDeError } from "~/lib/api";

import type { Route } from "./+types/profesores";
import { CampoSelect, CampoTexto } from "./components/Campo";
import { FilaMateria } from "./components/FilaMateria";

export function meta() {
  return [{ title: "Profesores — Instituto Fibonacci" }];
}

type HabilitarRequest = InferRequestType<
  typeof api.profesores.materias.$post
>["json"];

// Todo el estado de la pantalla va en la URL, así se comparte y sobrevive a
// una recarga: `?profesor=<id>` (el elegido), `buscar` (el texto del buscador)
// y `despues` (el cursor de la página de materias para agregar). Se piden en
// paralelo los profesores y, si hay uno elegido, sus materias y las que se le
// pueden agregar. La API decide el acceso (`controlarAcceso`).
export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const params = new URL(request.url).searchParams;
  const profesorId = params.get("profesor") ?? "";
  const q = params.get("buscar") ?? "";
  const despues = params.get("despues") ?? undefined;

  const [resProfesores, resHabilitadas, resDisponibles] = await Promise.all([
    api.profesores.$get(),
    profesorId
      ? api.profesores[":id"].materias.$get({ param: { id: profesorId } })
      : null,
    profesorId
      ? api.profesores[":id"].materias.disponibles.$get({
          param: { id: profesorId },
          query: { q, despues },
        })
      : null,
  ]);

  controlarAcceso(resProfesores);
  if (!resProfesores.ok) {
    throw data("No se pudieron cargar los profesores", {
      status: resProfesores.status,
    });
  }
  const profesores = await resProfesores.json();
  if (!resHabilitadas || !resDisponibles) {
    return { profesores, profesorId, materias: null, error: null };
  }

  controlarAcceso(resHabilitadas);
  controlarAcceso(resDisponibles);
  if (!resHabilitadas.ok) {
    return { profesores, profesorId, materias: null, error: await mensajeDeError(resHabilitadas) };
  }
  if (!resDisponibles.ok) {
    return { profesores, profesorId, materias: null, error: await mensajeDeError(resDisponibles) };
  }
  const materias = {
    habilitadas: await resHabilitadas.json(),
    disponibles: await resDisponibles.json(),
  };
  return { profesores, profesorId, materias, error: null };
}

// Agregar o quitar una materia. La envía cada fila con su `useFetcher`
// (`FilaMateria`); después React Router vuelve a correr el loader y la materia
// aparece en la otra lista.
export async function clientAction({ request }: Route.ClientActionArgs) {
  const json: HabilitarRequest = await request.json();
  const res = await api.profesores.materias.$post({ json });
  controlarAcceso(res);
  if (!res.ok) return { error: await mensajeDeError(res) };
  return { guardado: await res.json() };
}

export default function Profesores({ loaderData }: Route.ComponentProps) {
  const { profesores, profesorId, materias, error } = loaderData;
  const [params, setParams] = useSearchParams();
  const elegido = profesores.find((p) => p.id === profesorId);
  const buscar = params.get("buscar") ?? "";
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);
  const buscador = useRef<HTMLInputElement>(null);

  // Si la URL cambia desde afuera (volver atrás, otro profesor), el buscador la
  // sigue; mientras se escribe no, para no pisar lo que se está tipeando.
  useEffect(() => {
    if (buscador.current && document.activeElement !== buscador.current) {
      buscador.current.value = buscar;
    }
  }, [buscar]);

  // Otro profesor: la búsqueda y la página arrancan de cero.
  function elegir(id: string) {
    setParams(id ? { profesor: id } : {}, { replace: true, preventScrollReset: true });
  }

  // 300 ms sin escribir: un pedido por búsqueda, no por tecla. `replace` no
  // llena el historial, y una búsqueda nueva vuelve a la primera página.
  function alEscribir(texto: string) {
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => {
      const nuevos = new URLSearchParams(params);
      if (texto.trim()) nuevos.set("buscar", texto);
      else nuevos.delete("buscar");
      nuevos.delete("despues");
      setParams(nuevos, { replace: true, preventScrollReset: true });
    }, 300);
  }

  // La página siguiente de materias para agregar (con el mismo profesor y la
  // misma búsqueda). Es un enlace normal: el botón Atrás vuelve a la anterior.
  function enlaceSiguiente(cursor: string) {
    const nuevos = new URLSearchParams(params);
    nuevos.set("despues", cursor);
    return `?${nuevos}`;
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
            <section className={css({ mt: "8" })}>
              {/* Ficha del profesor: encabezado de las dos cards, porque es de ambas. */}
              <div className={hstack({ gap: "3" })}>
                <Avatar src={elegido.imagen} tamaño="grande" />
                <div>
                  <h2 className={css({ textStyle: "titulo", color: "heading" })}>
                    {elegido.nombre}
                  </h2>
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
              ) : (
                materias && (
                  // Lo que tiene y lo que se le puede agregar, en dos cards: una
                  // debajo de la otra en el celular (primero lo que tiene, que es
                  // lo que se revisa) y lado a lado desde `md`. Cada una mide lo
                  // que su contenido (`alignItems: start`), sin estirarse.
                  <div className={grid({ mt: "6", columns: { base: 1, md: 2 }, gap: "4", alignItems: "start" })}>
                    <Card tipo="panel">
                      <CardTitulo>Materias que puede dar</CardTitulo>
                      {materias.habilitadas.length === 0 ? (
                        <p className={css({ mt: "2", textStyle: "detalle" })}>
                          Todavía no puede dar ninguna materia.
                        </p>
                      ) : (
                        <ul className={vstack({ mt: "2", gap: "1", alignItems: "stretch" })}>
                          {materias.habilitadas.map((m) => (
                            <li key={m.id}>
                              <FilaMateria profesorId={elegido.id} materia={m} accion="quitar">
                                {!m.activa && (
                                  <span className={css({ ml: "2", textStyle: "detalle" })}>inactiva</span>
                                )}
                              </FilaMateria>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Card>

                    <Card tipo="panel">
                      <CardTitulo>Agregar materia</CardTitulo>
                      <div role="search" className={css({ mt: "2" })}>
                        <CampoTexto
                          ref={buscador}
                          type="search"
                          etiqueta="Buscar materia"
                          defaultValue={buscar}
                          placeholder="Por ejemplo, álgebra"
                          autoComplete="off"
                          onChange={(e) => alEscribir(e.target.value)}
                        />
                      </div>
                      {materias.disponibles.materias.length === 0 ? (
                        <p className={css({ mt: "3", textStyle: "detalle" })}>
                          {buscar
                            ? `No hay materias para agregar que contengan «${buscar}».`
                            : "Ya puede dar todas las materias activas del catálogo."}
                        </p>
                      ) : (
                        <ul className={vstack({ mt: "3", gap: "1", alignItems: "stretch" })}>
                          {materias.disponibles.materias.map((m) => (
                            <li key={m.id}>
                              <FilaMateria profesorId={elegido.id} materia={m} accion="agregar" />
                            </li>
                          ))}
                        </ul>
                      )}
                      {materias.disponibles.siguiente && (
                        <Link
                          to={enlaceSiguiente(materias.disponibles.siguiente)}
                          preventScrollReset
                          className={css({ display: "inline-block", mt: "3", textDecoration: "underline" })}
                        >
                          Ver más
                        </Link>
                      )}
                    </Card>
                  </div>
                )
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
