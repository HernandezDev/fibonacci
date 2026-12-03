import { z } from "zod";

import type { Rol } from "../../app/shared/permisos";

// Lo que el admin puede mandar a la API de usuarios (`/api/usuarios`).

// Los roles que el admin puede dar o sacar desde la vista. `admin` no: se pone
// a mano en la base (ver "Primer admin" en CLAUDE.md) y la ruta lo conserva.
export type RolEditable = Exclude<Rol, "admin">;
export const ROLES_EDITABLES = ["alumno", "profesor"] as const satisfies readonly RolEditable[];

// Listado paginado: la página llega como texto en la query (`coerce`).
export const listarUsuarios = z.object({
  page: z.coerce.number().int().min(1).default(1),
});

// Los roles nuevos del usuario (entre los editables). Al menos uno.
export const actualizarRolesUsuario = z.object({
  roles: z
    .array(z.enum(ROLES_EDITABLES))
    .min(1, { error: "El usuario debe tener al menos un rol asignado" }),
});
