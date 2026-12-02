import {
  Link,
  redirect,
  type ShouldRevalidateFunctionArgs,
  useSearchParams,
} from "react-router";
import { css } from "styled-system/css";
import { grid, hstack } from "styled-system/patterns";

import { Avatar } from "~/components/Avatar";
import { ButtonLink } from "~/components/Button";
import {
  Card,
  CardAcciones,
  CardHorario,
  CardTitulo,
} from "~/components/Card";
import { api, controlarAcceso, mensajeDeError } from "~/lib/api";
import { formatearPrecio } from "~/lib/precios";
import { useSeleccion } from "~/lib/seleccion-contexto";
import type { TurnoSeleccionado } from "~/lib/seleccion";
import { sesionContext } from "~/lib/sesion";
import { loginPara } from "~/lib/volver";

import type { Route } from "./+types/reservar";
import { BotonElegirTurno } from "./components/BotonElegirTurno";

export function meta() {
  return [{ title: "Reservar — Instituto Fibonacci" }];
}

type Materia = { id: string; nombre: string; precioPorBloque: number };

// Turnos libres de los próximos 7 días. Se piden una sola vez y sin filtro:
// el filtro por materia se aplica acá, en el cliente (son pocos datos). Sin
// sesión, a `/login`; sin el permiso `disponibilidad: listar`, la API responde
// 403 y `controlarAcceso` manda a `/home`.
export async function clientLoader({ context, request }: Route.ClientLoaderArgs) {
  if (!context.get(sesionContext)) throw redirect(loginPara(request.url));

  const res = await api.turnos.disponibles.$get({ query: {} });
  controlarAcceso(res);
  if (!res.ok) {
    return { error: await mensajeDeError(res), turnos: [], materias: [] };
  }

  const turnos = (await res.json()).map((t) => ({
    ...t,
    inicio: new Date(t.inicio),
    fin: new Date(t.fin),
  }));

  // Las opciones del selector salen de los mismos turnos: sus materias, sin
  // repetir y por nombre. Así no hace falta otro endpoint.
  const porId = new Map<string, Materia>();
  for (const t of turnos) porId.set(t.materia.id, t.materia);
  const materias = [...porId.values()].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es"),
  );

  return { error: null, turnos, materias };
}

// Cambiar `?materia=` no vuelve a pedir los turnos: el filtro es local. Lo
// demás (otra ruta, un envío de formulario) sigue el comportamiento normal.
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (!formMethod && currentUrl.pathname === nextUrl.pathname) return false;
  return defaultShouldRevalidate;
}

export default function Reservar({ loaderData }: Route.ComponentProps) {
  const { error, turnos, materias } = loaderData;
  const { cantidad } = useSeleccion();
  // La materia elegida vive en la URL: se puede compartir y sobrevive a una
  // recarga. Se lee acá y no en el loader, porque el loader no corre al
  // cambiarla.
  // Cada card es un turno de UNA materia (una fila de la API): así se agrega al
  // carrito con los datos de profesor, materia, horario y tarifa. Con "Todas",
  // un turno aparece una vez por cada materia que da el profesor (maqueta: son
  // muchas cards).
  const [params, setParams] = useSearchParams();
  const materiaId = params.get("materia") ?? "";
  const elegida = materias.find((m) => m.id === materiaId);

  const visibles = materiaId
    ? turnos.filter((t) => t.materia.id === materiaId)
    : turnos;

  function elegir(id: string) {
    setParams(id ? { materia: id } : {}, {
      replace: true,
      preventScrollReset: true,
    });
  }

  return (
    <main className={css({ maxW: "960px", mx: "auto", px: "6", py: "16" })}>
      <div
        className={css({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "3",
        })}
      >
        <h1
          className={css({
            fontSize: { base: "2xl", md: "3xl" },
            fontWeight: "bold",
            color: "heading",
          })}
        >
          Reservar un turno
        </h1>
        <ButtonLink
          to="/alumno/checkout"
          className={css({ display: "inline-flex" })}
        >
          Checkout ({cantidad})
        </ButtonLink>
      </div>

      {error ? (
        <p role="alert" className={css({ mt: "6", color: "danger" })}>
          {error}
        </p>
      ) : turnos.length === 0 ? (
        <p className={css({ mt: "8" })}>
          No hay turnos libres en los próximos 7 días.
        </p>
      ) : (
        <>
          <label className={css({ mt: "8", display: "block", maxW: "sm" })}>
            Materia
            <select
              value={elegida ? materiaId : ""}
              onChange={(e) => elegir(e.target.value)}
              className={css({
                display: "block",
                w: "full",
                mt: "1",
                px: "4",
                py: "2.5",
                rounded: "lg",
                borderWidth: "1px",
                borderColor: "border",
                bg: "bg",
              })}
            >
              <option value="">Todas las materias</option>
              {materias.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </label>

          {visibles.length === 0 ? (
            // Solo pasa con una materia de la URL que no tiene turnos (o no
            // existe): las del selector salen de los mismos turnos.
            <p className={css({ mt: "8" })}>
              No hay turnos libres de esa materia en los próximos 7 días.{" "}
              <Link
                to="/alumno/reservar"
                replace
                className={css({ textDecoration: "underline" })}
              >
                Ver todas las materias
              </Link>
            </p>
          ) : (
            <div
              className={grid({
                mt: "8",
                columns: { base: 1, md: 2, lg: 3 },
                gap: "4",
              })}
            >
              {visibles.map((t) => {
                const turnoSeleccionado: TurnoSeleccionado = {
                  profesorId: t.profesor.id,
                  profesorNombre: t.profesor.nombre,
                  materiaId: t.materia.id,
                  materiaNombre: t.materia.nombre,
                  precioPorBloque: t.materia.precioPorBloque,
                  inicio: t.inicio.toISOString(),
                  fin: t.fin.toISOString(),
                };
                const clave = `${turnoSeleccionado.profesorId}-${turnoSeleccionado.inicio}-${turnoSeleccionado.materiaId}`;
                return (
                  <Card key={clave} tipo="turno">
                    <CardTitulo>{t.materia.nombre}</CardTitulo>
                    <div className={hstack({ gap: "2" })}>
                      <Avatar src={t.profesor.imagen} tamaño="chico" />
                      <p className={css({ textStyle: "detalle" })}>
                        {t.profesor.nombre}
                      </p>
                    </div>
                    <CardHorario inicia={t.inicio} termina={t.fin} />
                    <CardAcciones>
                      <span className={css({ fontWeight: "semibold" })}>
                        {formatearPrecio(t.materia.precioPorBloque)}
                      </span>
                      <BotonElegirTurno turno={turnoSeleccionado} />
                    </CardAcciones>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </main>
  );
}
