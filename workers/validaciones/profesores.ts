import { z } from "zod";

// Lo que el cliente puede mandar a la API de profesores (`/api/profesores`).

// Materias que se le pueden agregar a un profesor: búsqueda opcional por nombre
// y cursor para seguir desde la página anterior. El cursor es el id de la
// última materia vista; la API ubica su nombre para seguir el orden.
export const buscarMateriasDisponibles = z.object({
  q: z.string().trim().max(100).optional(),
  despues: z.uuid().optional(),
});
