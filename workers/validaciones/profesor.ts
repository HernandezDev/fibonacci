import { z } from "zod";

// La tabla solo se usa como tipo (`satisfies CamposDe<typeof profesorMateria>`).
import type { profesorMateria } from "../db";
import type { CamposDe } from "./campos";

// Lo que el profesor puede mandar sobre sus propias materias
// (`/api/profesor/materias`). El profesor sale de la sesión; la materia, del
// parámetro de la ruta.
// Ofrecerla o no (`activo`) y su precio por turno, en pesos enteros. Los dos
// van en el mismo pedido cuando hace falta: la base no deja activar una
// materia sin precio (`profesor_materia_activa_con_precio`), y lo revisa al
// terminar cada sentencia. `int32`: es lo que entra en la columna `integer`.
export const editarMiMateria = z
  .object({
    activo: z.boolean().optional(),
    precioPorBloque: z
      .int32({ error: "El precio tiene que ser un número entero" })
      .positive({ error: "El precio tiene que ser mayor que 0" })
      .optional(),
  } satisfies CamposDe<typeof profesorMateria>)
  .refine((c) => c.activo !== undefined || c.precioPorBloque !== undefined, {
    error: "No hay nada para cambiar",
  });
