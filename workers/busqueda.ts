import { sql, type SQLWrapper } from "drizzle-orm";

// Búsqueda por texto que ignora tildes y mayúsculas y tolera errores de tipeo.
// Usa `sin_tildes()` y `word_similarity()` de la migración
// `drizzle/0008_busqueda.sql` (`unaccent` y `pg_trgm`).

// Umbral de `word_similarity` (0 a 1): más bajo, más tolerante a errores.
// Medido contra el catálogo de dev: los errores de tipeo reales dan de 0.5
// ("calulo" → "Cálculo", "fisca" → "Física") a 0.83, y los falsos positivos,
// hasta 0.43 ("progra" → "Probabilidad", "geom" → "General", "matematica" →
// "Estadística"). Ajustarlo si el catálogo crece con nombres parecidos.
const UMBRAL = 0.45;

// Con menos letras, los trigramas no son confiables: "geo" da 0.5 contra
// "General" (comparten "ge"). Un texto tan corto se busca solo como "contiene".
const LETRAS_PARA_PARECIDO = 4;

// En LIKE / ILIKE, `%` y `_` son comodines y `\` es el escape: se escapan para
// que lo que escribió el usuario se busque como texto. Sin esto, buscar "%"
// traería todo.
export function escaparLike(texto: string) {
  return texto.replace(/[\\%_]/g, "\\$&");
}

// Coincide si alguna columna contiene el texto (sin tildes ni mayúsculas) o,
// desde `LETRAS_PARA_PARECIDO` letras, se le parece. LIKE cubre lo escrito bien
// aunque sea corto ("geo"); `word_similarity`, los errores de tipeo.
// `word_similarity` y no `similarity`: compara con la palabra del nombre que
// más se parece ("geomtria" contra "Geometría Analítica"), no con el nombre
// entero. Los valores viajan como parámetros: no hay inyección SQL.
export function coincide(q: string, ...columnas: SQLWrapper[]) {
  const patron = `%${escaparLike(q)}%`;
  const conParecido = q.trim().length >= LETRAS_PARA_PARECIDO;
  return sql`(${sql.join(
    columnas.map((col) =>
      conParecido
        ? sql`(sin_tildes(${col}) like sin_tildes(${patron})
            or word_similarity(sin_tildes(${q}), sin_tildes(${col})) >= ${UMBRAL})`
        : sql`sin_tildes(${col}) like sin_tildes(${patron})`,
    ),
    sql` or `,
  )})`;
}
