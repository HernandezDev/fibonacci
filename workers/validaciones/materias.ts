import { z } from "zod";

// La tabla solo se usa como tipo (`satisfies CamposDe<typeof materia>`): con
// `import type` este archivo no arrastra Drizzle ni el esquema en ejecución.
import type { materia } from "../db";
import type { CamposDe } from "./campos";

// Lo que el admin puede mandar a la API del catálogo de materias
// (`/api/materias`).

const nombre = z.string().trim().min(1).max(100);

// Alta de una materia del catálogo.
export const crearMateria = z.object({
  nombre,
} satisfies CamposDe<typeof materia>);

// Edición de una materia: renombrarla, activarla o desactivarla. Los dos campos
// son opcionales (`.partial()` va después del `satisfies`, que pide los tipos de
// las columnas), pero tiene que venir al menos uno.
export const actualizarMateria = z
  .object({
    nombre,
    activo: z.boolean(),
  } satisfies CamposDe<typeof materia>)
  .partial()
  .refine((v) => v.nombre !== undefined || v.activo !== undefined, {
    error: "Debe indicar nombre o activo",
  });
