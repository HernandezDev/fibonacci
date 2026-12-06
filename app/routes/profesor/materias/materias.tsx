import type { InferRequestType } from "hono/client";
import { data } from "react-router";
import { css } from "styled-system/css";
import { grid, vstack } from "styled-system/patterns";

import { Card, CardTitulo } from "~/components/Card";
import { api, controlarAcceso, mensajeDeError } from "~/lib/api";

import type { Route } from "./+types/materias";
import { FilaMiMateria } from "./components/FilaMiMateria";

export function meta() {
  return [{ title: "Mis materias — Instituto Fibonacci" }];
}

type EditarRequest = InferRequestType<
  (typeof api.profesor.materias)[":id"]["$patch"]
>["json"];

// Las materias que el admin le habilitó al profesor de la sesión. La API decide
// el acceso (`controlarAcceso`); un error se muestra en la página.
export async function clientLoader() {
  const res = await api.profesor.materias.$get();
  controlarAcceso(res);
  if (!res.ok) {
    throw data("No se pudieron cargar tus materias", { status: res.status });
  }
  return { materias: await res.json() };
}

// Ofrecer o dejar de ofrecer una materia. La envía cada fila (`FilaMiMateria`)
// con su `useFetcher`. Ofrecerla manda también el precio, en el mismo pedido:
// la base no deja activar una materia sin precio. Después React Router vuelve a
// correr el loader y la materia aparece en la otra lista.
export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const intent = form.get("intent");
  const precio = Number(form.get("precio"));

  const json: EditarRequest =
    intent === "activar"
      ? { activo: true, precioPorBloque: precio }
      : { activo: false };

  const res = await api.profesor.materias[":id"].$patch({ param: { id }, json });
  controlarAcceso(res);
  if (!res.ok) return { error: await mensajeDeError(res) };
  return { guardada: await res.json() };
}

export default function MisMaterias({ loaderData }: Route.ComponentProps) {
  const ofrecidas = loaderData.materias.filter((m) => m.activa);
  const paraOfrecer = loaderData.materias.filter((m) => !m.activa);

  return (
    <main className={css({ maxW: "960px", mx: "auto", px: "6", py: "16" })}>
      <h1
        className={css({
          fontSize: { base: "2xl", md: "3xl" },
          fontWeight: "bold",
          color: "heading",
        })}
      >
        Mis materias
      </h1>
      <p className={css({ mt: "2" })}>
        Las materias que el instituto te habilitó. Solo las que ofrecés
        aparecen para reservar.
      </p>

      {loaderData.materias.length === 0 ? (
        <p className={css({ mt: "6", textStyle: "detalle" })}>
          Todavía no tenés materias habilitadas. Pedíselas al instituto.
        </p>
      ) : (
        // Como en `/admin/profesores`: dos cards, una debajo de la otra en el
        // celular (primero lo que ofrece, que es lo que se revisa) y lado a
        // lado desde `md`. Cada una mide lo que su contenido.
        <div
          className={grid({
            mt: "6",
            columns: { base: 1, md: 2 },
            gap: "4",
            alignItems: "start",
          })}
        >
          <Card tipo="panel">
            <CardTitulo>Materias que ofrecés</CardTitulo>
            {ofrecidas.length === 0 ? (
              <p className={css({ mt: "2", textStyle: "detalle" })}>
                Todavía no ofrecés ninguna materia.
              </p>
            ) : (
              <ul className={vstack({ mt: "2", gap: "1", alignItems: "stretch" })}>
                {ofrecidas.map((m) => (
                  <li key={m.id}>
                    <FilaMiMateria materia={m} accion="quitar" />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card tipo="panel">
            <CardTitulo>Para ofrecer</CardTitulo>
            {paraOfrecer.length === 0 ? (
              <p className={css({ mt: "2", textStyle: "detalle" })}>
                Ya ofrecés todas tus materias.
              </p>
            ) : (
              <>
                <p className={css({ mt: "1", textStyle: "detalle" })}>
                  Poné el precio por turno, en pesos, y tocá +.
                </p>
                <ul className={vstack({ mt: "2", gap: "1", alignItems: "stretch" })}>
                  {paraOfrecer.map((m) => (
                    <li key={m.id}>
                      <FilaMiMateria materia={m} accion="ofrecer" />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        </div>
      )}
    </main>
  );
}
