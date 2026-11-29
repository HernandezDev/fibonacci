import { css } from "styled-system/css";

import { ButtonLink } from "~/components/Button";
import { CalendarWeekGrid, type TurnoDeGrillaSemanal } from "~/components/CalendarWeekGrid";
import { api, controlarAcceso, mensajeDeError } from "~/lib/api";

import type { Route } from "./+types/agenda";

// Agenda del alumno (A3): sus próximos turnos en la grilla semanal. Esta ruta
// solo pide los datos y los adapta; cómo se ubican los bloques en la semana lo
// resuelven `lib/semana.ts` y `CalendarWeekGrid`, que no consultan la API.
//
// La API decide quién puede ver esto (permiso `agenda: ["alumno"]`): sin sesión
// responde 401 y sin permiso, 403. Acá solo se elige a qué pantalla ir.

export function meta() {
  return [{ title: "Agenda — Instituto Fibonacci" }]; // título de la pestaña del navegador
}

export async function clientLoader() {
  const res = await api.turnos.agenda.alumno.$get(); // GET /api/turnos/agenda/alumno: los turnos del alumno de la sesión que todavía no terminaron
  controlarAcceso(res); // sin sesión (401) va a /login; sin permiso (403), a /home
  if (!res.ok) return { error: await mensajeDeError(res) }; // otro error: se muestra en la página, no en la pantalla de error de la ruta

  const turnos: TurnoDeGrillaSemanal[] = (await res.json()).map((turno) => ({
    id: turno.id, // identifica el turno (la grilla lo usa para armar la key de cada bloque)
    inicio: new Date(turno.inicio), // la API manda texto ISO; la grilla necesita un Date
    fin: new Date(turno.fin), // ídem
    titulo: turno.materia.nombre, // lo que dice el bloque: la materia
    subtitulo: turno.profesor.nombre, // para el alumno, el subtítulo es el profesor
  }));
  return { turnos }; // llega al componente como `loaderData`
}

export default function Agenda({ loaderData }: Route.ComponentProps) {
  return (
    <main className={css({ maxW: "960px", mx: "auto", px: "6", py: "16" })}>
      {/* Título a la izquierda y la acción principal a la derecha; si no entran, se acomodan en dos filas. */}
      <div
        className={css({
          display: "flex", // en fila
          flexWrap: "wrap", // si falta lugar, el botón pasa abajo
          alignItems: "center", // alineados al medio
          justifyContent: "space-between", // uno en cada punta
          gap: "3", // separación cuando pasan a dos filas
        })}
      >
        <h1 className={css({ fontSize: { base: "2xl", md: "3xl" }, fontWeight: "bold", color: "heading" })}>Agenda</h1>
        {/* Siempre visible: la acción principal no puede quedar escondida en el Drawer. */}
        <ButtonLink to="/alumno/reservar" className={css({ display: "inline-flex" })}>
          Reservar clase
        </ButtonLink>
      </div>

      {/* Si el loader devolvió un error, se muestra acá; si no, la agenda. */}
      {loaderData.error !== undefined ? (
        <p role="alert" className={css({ mt: "6", color: "danger" })}>
          {loaderData.error}
        </p>
      ) : (
        <>
          {/* Alumno nuevo o sin reservas: un texto que explica por qué la grilla está vacía. */}
          {loaderData.turnos.length === 0 && (
            <p className={css({ mt: "6" })}>Todavía no reservaste ninguna clase. Cuando reserves, va a aparecer acá.</p>
          )}
          {/* La grilla se dibuja siempre, así se ve la semana aunque no haya turnos. */}
          <CalendarWeekGrid turnos={loaderData.turnos} className={css({ mt: "6" })} />
        </>
      )}
    </main>
  );
}