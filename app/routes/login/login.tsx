import { redirect } from "react-router";
import { css } from "styled-system/css";

import { Card, CardTitulo } from "~/components/Card";
import { DiagonalDashBackground } from "~/components/DiagonalDashBackground";
import { Logo } from "~/components/Logo";
import { sesionContext } from "~/lib/sesion";
import { rutaDeVuelta } from "~/lib/volver";

import type { Route } from "./+types/login";
import { GoogleSignInButton } from "./components/GoogleSignInButton";

export function meta() {
  return [{ title: "Iniciar sesión — Instituto Fibonacci" }];
}

// A dónde ir después de entrar: la ruta de `?volver=` (la que pidió sesión,
// por ejemplo `/alumno/reservar` desde la landing) o, si no hay, `/home`, que
// elige el panel. Con sesión ya iniciada se va directo. La sesión la cargó el
// layout `spa.tsx`.
export async function clientLoader({ context, request }: Route.ClientLoaderArgs) {
  const volver = new URL(request.url).searchParams.get("volver");
  const destino = rutaDeVuelta(volver) ?? "/home";
  if (context.get(sesionContext)) throw redirect(destino);
  return { destino };
}

export default function Login({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <DiagonalDashBackground />
      {/* El fondo es una capa fija con `zIndex: 1` por encima de la página
          (como en la landing): la card va arriba para que no la cruce. */}
      <main
        className={css({
          position: "relative",
          zIndex: "2",
          minH: "100dvh",
          display: "grid",
          placeItems: "center",
          px: "4",
          py: "12",
        })}
      >
        <Card tipo="panel" className={css({ w: "full", maxW: "sm", p: "8" })}>
          {/* `Logo` no recibe `className`: se centra con un contenedor. */}
          <div className={css({ display: "flex", justifyContent: "center" })}>
            <Logo size="lg" />
          </div>
          <CardTitulo
            nivel={1}
            className={css({ mt: "6", fontSize: "2xl", fontWeight: "bold" })}
          >
            Iniciar sesión
          </CardTitulo>
          <GoogleSignInButton callbackURL={loaderData.destino} />
          <p className={css({ mt: "4", textStyle: "detalle" })}>
            Entrá con tu cuenta de Google para reservar tus clases de
            matemática.
          </p>
        </Card>
      </main>
    </>
  );
}
