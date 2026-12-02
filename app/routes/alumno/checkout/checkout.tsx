import type { InferRequestType } from "hono/client";
import { useEffect, useRef } from "react";
import {
  Link,
  redirect,
  useNavigate,
  useNavigation,
  useSubmit,
} from "react-router";
import { css } from "styled-system/css";
import { grid, hstack, vstack } from "styled-system/patterns";

import { Button, ButtonLink } from "~/components/Button";
import {
  Card,
  CardAcciones,
  CardHorario,
  CardTitulo,
} from "~/components/Card";
import { api, controlarAcceso } from "~/lib/api";
import { formatearPrecio } from "~/lib/precios";
import { useSeleccion } from "~/lib/seleccion-contexto";
import { sesionContext } from "~/lib/sesion";
import { loginPara } from "~/lib/volver";

import type { Route } from "./+types/checkout";

export function meta() {
  return [{ title: "Checkout — Instituto Fibonacci" }];
}

type CheckoutRequest = InferRequestType<typeof api.turnos.checkout.$post>["json"];

export async function clientLoader({ context, request }: Route.ClientLoaderArgs) {
  if (!context.get(sesionContext)) throw redirect(loginPara(request.url));
  return null;
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const res = await api.turnos.checkout.$post({
    json: (await request.json()) as CheckoutRequest,
  });
  controlarAcceso(res);
  if (!res.ok) {
    const cuerpo: unknown = await res.json().catch(() => null);
    if (
      typeof cuerpo === "object" &&
      cuerpo !== null &&
      "error" in cuerpo &&
      typeof cuerpo.error === "string"
    ) {
      return {
        error: cuerpo.error,
        indice:
          "indice" in cuerpo && typeof cuerpo.indice === "number"
            ? cuerpo.indice
            : null,
      };
    }
    return {
      error: "Algo salió mal. Probá de nuevo.",
      indice: null,
    };
  }
  return { error: null, reservas: await res.json() };
}

export default function Checkout({
  actionData,
}: Route.ComponentProps) {
  const { cantidad, descartar, quitar, turnos } = useSeleccion();
  const navigation = useNavigation();
  const navigate = useNavigate();
  const submit = useSubmit();
  const procesado = useRef(false);
  const total = turnos.reduce(
    (suma, turno) => suma + turno.precioPorBloque,
    0,
  );
  const enviando = navigation.state !== "idle";

  useEffect(() => {
    if (actionData && !actionData.error && !procesado.current) {
      procesado.current = true;
      descartar();
      navigate("/alumno/agenda", { replace: true });
    }
  }, [actionData, descartar, navigate]);

  function confirmar() {
    const body: CheckoutRequest = {
      turnos: turnos.map((turno) => ({
        profesorId: turno.profesorId,
        materiaId: turno.materiaId,
        iniciaEn: turno.inicio,
        precioEsperado: turno.precioPorBloque,
      })),
    };
    submit(body, { method: "post", encType: "application/json" });
  }

  return (
    <main className={css({ maxW: "960px", mx: "auto", px: "6", py: "16" })}>
      <div
        className={css({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "3",
        })}
      >
        <h1
          className={css({
            fontSize: { base: "2xl", md: "3xl" },
            fontWeight: "bold",
            color: "heading",
          })}
        >
          Checkout
        </h1>
        <ButtonLink
          to="/alumno/reservar"
          variant="secondary"
          className={css({ display: "inline-flex" })}
        >
          Volver
        </ButtonLink>
      </div>

      {cantidad === 0 ? (
        <div className={vstack({ alignItems: "flex-start", gap: "4", mt: "8" })}>
          <p>Tu selección está vacía.</p>
          <Link
            to="/alumno/reservar"
            className={css({
              color: "primary",
              textDecoration: "underline",
            })}
          >
            Buscar clases
          </Link>
        </div>
      ) : (
        <div
          className={grid({
            columns: { base: 1, lg: 2 },
            gap: "6",
            mt: "8",
            alignItems: "start",
          })}
        >
          <section
            aria-labelledby="clases-seleccionadas"
            className={css({ order: { base: 1, lg: 0 } })}
          >
            <h2
              id="clases-seleccionadas"
              className={css({
                mb: "4",
                fontSize: "xl",
                fontWeight: "semibold",
                color: "heading",
              })}
            >
              Clases seleccionadas ({cantidad})
            </h2>
            <div
              className={vstack({
                alignItems: "stretch",
                gap: "4",
                maxH: { base: "40dvh", lg: "calc(100dvh - 18rem)" },
                overflowY: "auto",
                overscrollBehaviorY: "contain",
                pr: "2",
              })}
            >
              {turnos.map((turno, indice) => {
                const rechazado =
                  actionData?.error !== null &&
                  actionData?.error !== undefined &&
                  actionData.indice === indice;
                return (
                  <Card
                    key={`${turno.profesorId}-${turno.inicio}-${turno.materiaId}`}
                    tipo="clase"
                    className={
                      rechazado
                        ? css({ bg: "danger.bg", borderColor: "danger" })
                        : undefined
                    }
                  >
                    <CardTitulo>{turno.materiaNombre}</CardTitulo>
                    <p className={css({ textStyle: "detalle" })}>
                      {turno.profesorNombre}
                    </p>
                    <CardHorario
                      inicia={new Date(turno.inicio)}
                      termina={new Date(turno.fin)}
                    />
                    <CardAcciones>
                      <div
                        className={vstack({
                          alignItems: "stretch",
                          gap: "2",
                        })}
                      >
                        {rechazado && (
                          <p
                            className={css({
                              color: "danger",
                              fontWeight: "semibold",
                            })}
                          >
                            Turno no disponible
                          </p>
                        )}
                        <div
                          className={hstack({
                            gap: "3",
                            alignItems: "center",
                          })}
                        >
                          <span className={css({ fontWeight: "semibold" })}>
                            {formatearPrecio(turno.precioPorBloque)}
                          </span>
                          <Button
                            variant="secondary"
                            disabled={enviando}
                            onClick={() => quitar(turno)}
                            aria-label={`Quitar ${turno.materiaNombre} con ${turno.profesorNombre}`}
                          >
                            Quitar
                          </Button>
                        </div>
                      </div>
                    </CardAcciones>
                  </Card>
                );
              })}
            </div>
          </section>

          <aside
            aria-labelledby="resumen-checkout"
            className={vstack({
              alignItems: "stretch",
              gap: "4",
              order: { base: 0, lg: 1 },
              position: "sticky",
              top: { base: "0", lg: "4" },
              zIndex: 1,
              p: "6",
              rounded: "lg",
              borderWidth: "1px",
              borderColor: "border",
              bg: "bg.muted",
            })}
          >
            <h2
              id="resumen-checkout"
              className={css({
                fontSize: "xl",
                fontWeight: "semibold",
                color: "heading",
              })}
            >
              Resumen
            </h2>
            <p>
              {cantidad} {cantidad === 1 ? "clase" : "clases"}
            </p>
            <p className={hstack({ justify: "space-between", gap: "4" })}>
              {/* se muestra el total provisorio hasta que definamos el modo de la tarifa (bloque/hora) y codifiquemos que cada profesor ponga su precio/hora para cada materia */}
              <span>Total</span>
              <strong>{formatearPrecio(total)}</strong>
            </p>
            {/* Tarifas de prueba por bloque. El importe definitivo se valida en el servidor al confirmar; no se procesa ningún pago. */}
            {actionData?.error && (
              <p role="alert" className={css({ color: "danger" })}>
                {actionData.error}
              </p>
            )}
            <Button disabled={enviando} onClick={confirmar}>
              {enviando ? "Confirmando…" : "Confirmar reserva"}
            </Button>
            <Button
              variant="secondary"
              disabled={enviando}
              onClick={descartar}
            >
              Descartar selección
            </Button>
          </aside>
        </div>
      )}
    </main>
  );
}
