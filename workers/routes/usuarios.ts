import { asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { user } from "../db";
import { conSesion } from "../sesion";
import { validar } from "../validaciones/campos";

const TAMANO_PAGINA = 20;
const ROLES_EDITABLES = ["alumno", "profesor"] as const;

const listarUsuariosQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
});

const actualizarRolesUsuario = z.object({
  roles: z
    .array(z.enum(ROLES_EDITABLES))
    .min(1, "El usuario debe tener al menos un rol asignado"),
});

function parsearRoles(raw: string | null): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean),
    ),
  );
}

export const usuarios = new Hono<{ Bindings: Env }>()
  .get(
    "/",
    conSesion({ usuario: ["listar"] }),
    validar("query", listarUsuariosQuery),
    async (c) => {
      const { page } = c.req.valid("query");
      const offset = (page - 1) * TAMANO_PAGINA;

      const filas = await c.var.db
        .select({
          id: user.id,
          nombre: user.name,
          email: user.email,
          role: user.role,
        })
        .from(user)
        .orderBy(asc(user.name), asc(user.id))
        .limit(TAMANO_PAGINA + 1)
        .offset(offset);

      const haySiguiente = filas.length > TAMANO_PAGINA;
      const items = haySiguiente ? filas.slice(0, TAMANO_PAGINA) : filas;

      return c.json({
        items,
        page,
        haySiguiente,
      });
    },
  )
  .patch(
    "/:id",
    conSesion({ usuario: ["editar"] }),
    validar("json", actualizarRolesUsuario),
    async (c) => {
      const id = c.req.param("id");
      const { roles: rolesEditables } = c.req.valid("json");

      const [actual] = await c.var.db
        .select({ id: user.id, role: user.role })
        .from(user)
        .where(eq(user.id, id));

      if (!actual) {
        return c.json({ error: "Usuario no encontrado" }, 404);
      }

      const rolesActuales = parsearRoles(actual.role);
      const tieneAdmin = rolesActuales.includes("admin");

      // Se conservan los roles editables elegidos y se mantiene `admin` tal como estaba.
      const siguientesRoles = Array.from(
        new Set([
          ...rolesEditables.filter((r) =>
            (ROLES_EDITABLES as readonly string[]).includes(r),
          ),
          ...(tieneAdmin ? ["admin"] : []),
        ]),
      );

      if (siguientesRoles.length === 0) {
        return c.json(
          { error: "No se puede dejar un usuario sin roles" },
          400,
        );
      }

      const roleSerializado = siguientesRoles.join(",");

      const [actualizado] = await c.var.db
        .update(user)
        .set({ role: roleSerializado })
        .where(eq(user.id, id))
        .returning({
          id: user.id,
          nombre: user.name,
          email: user.email,
          role: user.role,
        });

      return c.json(actualizado);
    },
  );