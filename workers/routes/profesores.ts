import { and, asc, DrizzleQueryError, eq, notExists, sql } from "drizzle-orm";
import { Hono } from "hono";

import { coincide } from "../busqueda";
import { materia, profesorMateria, user } from "../db";
import type { Db } from "../pg-client";
import { conSesion } from "../sesion";
import { validar } from "../validaciones/campos";
import { buscarMateriasDisponibles } from "../validaciones/profesores";
import { habilitarMateria, idParam } from "../validaciones/turnos";

// Materias por página en el buscador para agregar.
const POR_PAGINA = 10;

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
  // Las materias que este profesor puede dar (`habilitado`), también las
  // inactivas del catálogo, para poder quitarlas. Es una lista corta: lo que el
  // admin le habilitó a una persona, no el catálogo entero.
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
        .select({ id: materia.id, nombre: materia.nombre, activa: materia.activo })
        .from(profesorMateria)
        .innerJoin(materia, eq(materia.id, profesorMateria.materiaId))
        .where(
          and(
            eq(profesorMateria.profesorId, id),
            eq(profesorMateria.habilitado, true),
          ),
        )
        .orderBy(asc(materia.nombre), asc(materia.id));
      return c.json(filas);
    },
  )
  // Las materias que se le pueden agregar: activas en el catálogo y que este
  // profesor todavía no puede dar (sin fila o con `habilitado = false`). El
  // catálogo puede crecer sin límite, así que va paginado y con búsqueda:
  // - `q`: el nombre contiene ese texto o se le parece, sin distinguir tildes
  //   ni mayúsculas (`coincide`). Solo filtra: el orden sigue siendo por
  //   nombre, porque el cursor depende de él.
  // - `despues`: el id de la última materia de la página anterior. Se sigue
  //   desde su `(nombre, id)`, el mismo orden del `order by`, así una materia
  //   que se agrega o se quita mientras tanto no corre las páginas.
  .get(
    "/:id/materias/disponibles",
    conSesion({ profesor: ["listar"] }),
    validar("param", idParam),
    validar("query", buscarMateriasDisponibles),
    async (c) => {
      const { id } = c.req.valid("param");
      const { q, despues } = c.req.valid("query");
      const db = c.var.db;
      if (!(await existeProfesor(db, id))) {
        return c.json({ error: "Profesor no encontrado" }, 404);
      }

      const filas = await db
        .select({ id: materia.id, nombre: materia.nombre })
        .from(materia)
        .where(
          and(
            eq(materia.activo, true),
            notExists(
              db
                .select({ uno: sql`1` })
                .from(profesorMateria)
                .where(
                  and(
                    eq(profesorMateria.materiaId, materia.id),
                    eq(profesorMateria.profesorId, id),
                    eq(profesorMateria.habilitado, true),
                  ),
                ),
            ),
            q ? coincide(q, materia.nombre) : undefined,
            // La subconsulta lleva su propio alias (`c`) escrito a mano: un
            // `alias()` de Drizzle dentro de `sql` se escribe sin el
            // `materia as ...` y Postgres no encuentra la tabla.
            despues
              ? sql`(${materia.nombre}, ${materia.id}) > (
                  select c.nombre, c.id from ${materia} c where c.id = ${despues}
                )`
              : undefined,
          ),
        )
        .orderBy(asc(materia.nombre), asc(materia.id))
        // Una de más para saber si hay otra página, sin COUNT(*).
        .limit(POR_PAGINA + 1);

      const pagina = filas.slice(0, POR_PAGINA);
      return c.json({
        materias: pagina,
        // Cursor de la página siguiente, o `null` si no hay más.
        siguiente: filas.length > POR_PAGINA ? (pagina.at(-1)?.id ?? null) : null,
      });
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
