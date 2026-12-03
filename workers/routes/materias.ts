import { eq } from "drizzle-orm";
import { Hono } from "hono";

import { materia } from "../db";
import { conSesion } from "../sesion";
import { validar } from "../validaciones/campos";
import { actualizarMateria, crearMateria } from "../validaciones/materias";
import { idParam } from "../validaciones/turnos";

// Catálogo de materias (`/api/materias`), lo administra el admin.
export const materias = new Hono<{ Bindings: Env }>()
  // Catálogo completo (también las inactivas), para administrarlo.
  .get("/", conSesion({ materia: ["listar"] }), async (c) => {
    const filas = await c.var.db
      .select({ id: materia.id, nombre: materia.nombre, activo: materia.activo })
      .from(materia)
      .orderBy(materia.nombre);
    return c.json(filas);
  })
  .post(
    "/",
    conSesion({ materia: ["crear"] }),
    validar("json", crearMateria),
    async (c) => {
      const { nombre } = c.req.valid("json");
      // El `unique` de la base decide si ya existe: sin fila devuelta, chocó.
      const [fila] = await c.var.db
        .insert(materia)
        .values({ nombre })
        .onConflictDoNothing({ target: materia.nombre })
        .returning({ id: materia.id, nombre: materia.nombre });
      if (!fila) {
        return c.json({ error: `Ya existe la materia "${nombre}"` }, 409);
      }
      return c.json(fila, 201);
    },
  )
  .patch(
    "/:id",
    conSesion({ materia: ["editar"] }),
    // Sin validar, un id que no es UUID llegaba a Postgres y daba 500.
    validar("param", idParam),
    validar("json", actualizarMateria),
    async (c) => {
      const { id } = c.req.valid("param");
      const body = c.req.valid("json");

      const camposActualizar: Partial<typeof materia.$inferInsert> = {};
      if (body.nombre !== undefined) camposActualizar.nombre = body.nombre;
      if (body.activo !== undefined) camposActualizar.activo = body.activo;

      try {
        const [actualizada] = await c.var.db
          .update(materia)
          .set(camposActualizar)
          .where(eq(materia.id, id))
          .returning({
            id: materia.id,
            nombre: materia.nombre,
            activo: materia.activo,
          });

        if (!actualizada) {
          return c.json({ error: "Materia no encontrada" }, 404);
        }

        return c.json(actualizada);
      } catch {
        // Si `nombre` choca con el índice único de `materia.nombre`
        return c.json({ error: "No se pudo actualizar la materia" }, 409);
      }
    },
  );