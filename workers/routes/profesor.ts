import { and, asc, DrizzleQueryError, eq } from "drizzle-orm";
import { Hono } from "hono";

import { materia, profesorMateria } from "../db";
import { conSesion } from "../sesion";
import { validar } from "../validaciones/campos";
import { editarMiMateria } from "../validaciones/profesor";
import { idParam } from "../validaciones/turnos";

// ¿El error es un `check` violado (`23514`)? Drizzle envuelve el error de `pg`
// en `DrizzleQueryError` y lo deja en `cause`.
function esCheckViolado(err: unknown) {
  const pg = err instanceof DrizzleQueryError ? err.cause : err;
  return (
    typeof pg === "object" && pg !== null && "code" in pg && pg.code === "23514"
  );
}

// Lo del profesor de la sesión (`/api/profesor`). Hoy, sus materias: las que el
// admin le habilitó, para ofrecerlas o no y ponerles precio. Siempre filtra por
// el profesor de la sesión: nunca se recibe un `profesorId`.
export const profesor = new Hono<{ Bindings: Env }>()
  // Sus materias habilitadas, por nombre. `enCatalogo` es `materia.activo`: si
  // el instituto la pausó, aparece igual pero no se puede ofrecer.
  .get("/materias", conSesion({ misMaterias: ["listar"] }), async (c) => {
    const filas = await c.var.db
      .select({
        id: materia.id,
        nombre: materia.nombre,
        activa: profesorMateria.activo,
        precioPorBloque: profesorMateria.precioPorBloque,
        enCatalogo: materia.activo,
      })
      .from(profesorMateria)
      .innerJoin(materia, eq(materia.id, profesorMateria.materiaId))
      .where(
        and(
          eq(profesorMateria.profesorId, c.var.usuario.id),
          eq(profesorMateria.habilitado, true),
        ),
      )
      .orderBy(asc(materia.nombre));
    return c.json(filas);
  })
  // Ofrecerla o no y cambiar su precio, en un solo `UPDATE`: así activar y
  // poner el precio pasan juntos el `check` de la base.
  .patch(
    "/materias/:id",
    conSesion({ misMaterias: ["editar"] }),
    validar("param", idParam),
    validar("json", editarMiMateria),
    async (c) => {
      const { id } = c.req.valid("param");
      const cambios = c.req.valid("json");
      const db = c.var.db;
      const deEste = and(
        eq(profesorMateria.profesorId, c.var.usuario.id),
        eq(profesorMateria.materiaId, id),
        eq(profesorMateria.habilitado, true),
      );

      // Que sea suya y esté habilitada (si no, 404, también si es de otro), y
      // que el instituto no la haya pausado si la quiere ofrecer.
      const [actual] = await db
        .select({ enCatalogo: materia.activo })
        .from(profesorMateria)
        .innerJoin(materia, eq(materia.id, profesorMateria.materiaId))
        .where(deEste);
      if (!actual) return c.json({ error: "Materia no encontrada" }, 404);
      if (cambios.activo && !actual.enCatalogo) {
        return c.json(
          { error: "El instituto pausó esta materia: no se puede ofrecer" },
          409,
        );
      }

      try {
        const [fila] = await db
          .update(profesorMateria)
          .set(cambios)
          .where(deEste)
          .returning({
            id: profesorMateria.materiaId,
            activa: profesorMateria.activo,
            precioPorBloque: profesorMateria.precioPorBloque,
          });
        // Entre las dos consultas el admin pudo deshabilitarla.
        if (!fila) return c.json({ error: "Materia no encontrada" }, 404);
        return c.json(fila);
      } catch (err) {
        // `profesor_materia_activa_con_precio`: activa y sin precio.
        if (esCheckViolado(err)) {
          return c.json(
            { error: "Para ofrecerla, primero poné un precio" },
            400,
          );
        }
        throw err;
      }
    },
  );
