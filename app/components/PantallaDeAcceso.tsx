import type { ReactNode } from "react";
import { css } from "styled-system/css";

import { Card, CardTitulo } from "./Card";
import { DiagonalDashBackground } from "./DiagonalDashBackground";

// Pantallas de acceso (login, registro, código, recuperar la contraseña): una
// `Card` centrada sobre el fondo de guiones de la landing, con el título como
// `h1`.
type Props = { titulo: string; children: ReactNode };

export function PantallaDeAcceso({ titulo, children }: Props) {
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
          <CardTitulo
            nivel={1}
            className={css({ fontSize: "2xl", fontWeight: "bold" })}
          >
            {titulo}
          </CardTitulo>
          {children}
        </Card>
      </main>
    </>
  );
}
