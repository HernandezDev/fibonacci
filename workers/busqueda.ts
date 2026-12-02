// En LIKE / ILIKE, `%` y `_` son comodines y `\` es el escape: se escapan para
// que lo que escribió el usuario se busque como texto. Sin esto, buscar "%"
// traería todo.
export function escaparLike(texto: string) {
  return texto.replace(/[\\%_]/g, "\\$&");
}

// Patrón de "contiene" para ILIKE: `%texto%`, con el texto escapado.
export function contiene(texto: string) {
  return `%${escaparLike(texto)}%`;
}
