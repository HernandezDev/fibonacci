// A dónde volver después de iniciar sesión. Una ruta que pide sesión manda a
// `/login?volver=<ruta>`, y el login la usa como `callbackURL` de Google (o
// redirige ahí si ya hay sesión). Así, el botón "Reservar clase" de la landing
// termina en `/alumno/reservar` y no en la primera sección del panel.

// Base cualquiera para interpretar rutas relativas: solo se compara el origen.
const BASE = "http://fibonacci.invalid";

/**
 * La ruta interna de `valor` (ruta, búsqueda y ancla), o `null` si no es una
 * ruta de este sitio. Frena las que llevarían a otro dominio (`//evil.com`,
 * `/\evil.com`, `https://...`): el parámetro viene de la URL y cualquiera
 * puede armar un enlace.
 */
export function rutaDeVuelta(valor: string | null): string | null {
  if (!valor?.startsWith("/")) return null;
  const url = new URL(valor, BASE);
  if (url.origin !== BASE) return null;
  // `/login` volvería a sí mismo.
  if (url.pathname === "/login") return null;
  return url.pathname + url.search + url.hash;
}

/** `/login` recordando la ruta actual del pedido. */
export function loginPara(requestUrl: string): string {
  const { pathname, search } = new URL(requestUrl);
  return `/login?${new URLSearchParams({ volver: pathname + search })}`;
}
