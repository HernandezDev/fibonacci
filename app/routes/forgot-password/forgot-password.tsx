import { Form, Link, redirect, useNavigation, useSearchParams } from "react-router";
import { css } from "styled-system/css";

import { Button } from "~/components/Button";
import { CampoTexto } from "~/components/Campo";
import { MensajeDeError } from "~/components/MensajeDeError";
import { PantallaDeAcceso } from "~/components/PantallaDeAcceso";
import { authClient } from "~/lib/auth-client";
import { mensajeDeErrorAuth } from "~/lib/errores-auth";
import { sesionContext } from "~/lib/sesion";

import type { Route } from "./+types/forgot-password";

export function meta() {
  return [{ title: "Recuperar la contraseña — Instituto Fibonacci" }];
}

export async function clientLoader({ context }: Route.ClientLoaderArgs) {
  if (context.get(sesionContext)) throw redirect("/home");
  return null;
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim();

  // El servidor responde igual tenga cuenta o no: el código solo llega si la
  // tiene. También sirve para sumar una contraseña a una cuenta de Google.
  const { error } = await authClient.emailOtp.requestPasswordReset({ email });
  if (error) return { error: mensajeDeErrorAuth(error) };
  return redirect(`/reset-password?${new URLSearchParams({ email })}`);
}

export default function ForgotPassword({ actionData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams();
  const enviando = useNavigation().state !== "idle";

  return (
    <PantallaDeAcceso titulo="Recuperar la contraseña">
      <p className={css({ mt: "4" })}>
        Te mandamos un código para elegir una contraseña nueva. Si entrás con
        Google, también sirve para sumar una contraseña.
      </p>
      <Form
        method="post"
        className={css({ mt: "6", display: "flex", flexDir: "column", gap: "4" })}
      >
        <CampoTexto
          etiqueta="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={searchParams.get("email") ?? undefined}
        />
        {actionData?.error && (
          <MensajeDeError>{actionData.error}</MensajeDeError>
        )}
        <Button
          type="submit"
          disabled={enviando}
          className={css({ display: "flex", w: "full" })}
        >
          {enviando ? "Enviando…" : "Mandar código"}
        </Button>
      </Form>
      <p className={css({ mt: "6", textStyle: "detalle" })}>
        <Link to="/login" className={css({ textDecoration: "underline" })}>
          Volver a iniciar sesión
        </Link>
      </p>
    </PantallaDeAcceso>
  );
}
