import { and, asc, DrizzleQueryError, eq, sql } from "drizzle-orm";
import { Hono } from "hono";

import { materia, profesorMateria, user } from "../db";
import type { Db } from "../pg-client";
import { conSesion } from "../sesion";
import { validar } from "../validaciones/campos";
import { habilitarMateria, idParam } from "../validaciones/turnos";

// Tiene el rol `profesor`. Los roles se guardan separados por comas
// ("admin,profesor"): se rodean de comas para no confundir un rol con parte de
// otro. Es la misma comparación que usa `/turnos/disponibles`.
const esProfesor = sql`',' || ${user.role} || ',' like '%,profesor,%'`;

async function existeProfesor(db: Db, id: string) {
  const [fila] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, id), esProfesor));
  return fila !== undefined;
}

// ¿El error es una FK violada (`23503`)? Drizzle envuelve el error de `pg` en
// `DrizzleQueryError` y lo deja en `cause`.
function esFkViolada(err: unknown) {
  const pg = err instanceof DrizzleQueryError ? err.cause : err;
  return (
    typeof pg === "object" && pg !== null && "code" in pg && pg.code === "23503"
  );
}

// Profesores y qué materias puede dar cada uno (`/api/profesores`). Lo
// administra el admin; el profesor decide aparte cuáles ofrece
// (`profesor_materia.activo`).
export const profesores = new Hono<{ Bindings: Env }>()
  // Todos los usuarios con el rol `profesor`, también los suspendidos (el admin
  // puede querer deshabilitarles materias igual).
  .get("/", conSesion({ profesor: ["listar"] }), async (c) => {
    const filas = await c.var.db
      .select({
        id: user.id,
        nombre: user.name,
        email: user.email,
        imagen: user.image,
        suspendido: user.banned,
      })
      .from(user)
      .where(esProfesor)
      .orderBy(asc(user.name));
    return c.json(filas.map((f) => ({ ...f, suspendido: f.suspendido === true })));
  })
  // Todo el catálogo (también las materias inactivas) y, de cada materia, si
  // este profesor puede darla. Sin fila en `profesor_materia`, no puede.
  .get(
    "/:id/materias",
    conSesion({ profesor: ["listar"] }),
    validar("param", idParam),
    async (c) => {
      const { id } = c.req.valid("param");
      const db = c.var.db;
      if (!(await existeProfesor(db, id))) {
        return c.json({ error: "Profesor no encontrado" }, 404);
      }

      const filas = await db
        .select({
          id: materia.id,
          nombre: materia.nombre,
          activa: materia.activo,
          habilitada: profesorMateria.habilitado,
        })
        .from(materia)
        .leftJoin(
          profesorMateria,
          and(
            eq(profesorMateria.materiaId, materia.id),
            eq(profesorMateria.profesorId, id),
          ),
        )
        .orderBy(asc(materia.nombre));
      return c.json(
        filas.map((f) => ({ ...f, habilitada: f.habilitada === true })),
      );
    },
  )
  // Habilitar o deshabilitar una materia a un profesor: crea la fila de
  // `profesor_materia` (con `activo` en `false`: el profesor la activa cuando
  // quiera) o cambia `habilitado`. Deshabilitar no borra nada: los turnos
  // viejos siguen y `materiaReservable` deja de ofrecerla.
  .post(
    "/materias",
    conSesion({ profesor: ["habilitarMateria"] }),
    validar("json", habilitarMateria),
    async (c) => {
      const { profesorId, materiaId, habilitado } = c.req.valid("json");
      const db = c.var.db;
      // La base no sabe de roles: que sea profesor lo verifica el servidor.
      if (!(await existeProfesor(db, profesorId))) {
        return c.json({ error: "Profesor no encontrado" }, 404);
      }

      try {
        const [fila] = await db
          .insert(profesorMateria)
          .values({ profesorId, materiaId, habilitado })
          .onConflictDoUpdate({
            target: [profesorMateria.profesorId, profesorMateria.materiaId],
            set: { habilitado },
          })
          .returning({
            materiaId: profesorMateria.materiaId,
            habilitado: profesorMateria.habilitado,
          });
        return c.json(fila);
      } catch (err) {
        // La FK hacia `materia`: esa materia no existe.
        if (esFkViolada(err)) {
          return c.json({ error: "Materia no encontrada" }, 404);
        }
        throw err;
      }
    },
  );
