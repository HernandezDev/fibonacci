import type { ReactNode } from "react";
import { css, cx } from "styled-system/css";

import { Card, CardTitulo } from "./Card";
import { DiagonalDashBackground } from "./DiagonalDashBackground";
import { Logo } from "./Logo";

// Pantallas de acceso (login, registro, código, recuperar la contraseña): una
// `Card` centrada sobre el fondo de guiones de la landing, con el título como
// `h1`. Solo el login muestra el logo (`logo`): las demás se abren desde ahí.
type Props = { titulo: string; logo?: boolean; children: ReactNode };

export function PantallaDeAcceso({ titulo, logo = false, children }: Props) {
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
          {logo && (
            // `Logo` no recibe `className`: se centra con un contenedor.
            <div className={css({ display: "flex", justifyContent: "center" })}>
              <Logo size="lg" />
            </div>
          )}
          <CardTitulo
            nivel={1}
            className={cx(
              css({ fontSize: "2xl", fontWeight: "bold" }),
              logo && css({ mt: "6" }),
            )}
          >
            {titulo}
          </CardTitulo>
          {children}
        </Card>
      </main>
    </>
  );
}
