import { Form, Link, redirect, useNavigation } from "react-router";
import { css } from "styled-system/css";

import { Button } from "~/components/Button";
import { CampoContrasena, CampoTexto } from "~/components/Campo";
import { MensajeDeError } from "~/components/MensajeDeError";
import { PantallaDeAcceso } from "~/components/PantallaDeAcceso";
import { authClient } from "~/lib/auth-client";
import { mensajeDeErrorAuth } from "~/lib/errores-auth";
import { sesionContext } from "~/lib/sesion";

import type { Route } from "./+types/reset-password";

export function meta() {
  return [{ title: "Contraseña nueva — Instituto Fibonacci" }];
}

// El email viene de `/forgot-password` (`?email=`). Sin él, vuelve ahí.
export async function clientLoader({
  context,
  request,
}: Route.ClientLoaderArgs) {
  if (context.get(sesionContext)) throw redirect("/home");
  const email = new URL(request.url).searchParams.get("email");
  if (!email) throw redirect("/forgot-password");
  return { email };
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const email = new URL(request.url).searchParams.get("email") ?? "";
  const form = await request.formData();
  const otp = String(form.get("otp") ?? "").trim();
  const password = String(form.get("password") ?? "");

  // Cambiar la contraseña cierra todas las sesiones: se entra de nuevo.
  const { error } = await authClient.emailOtp.resetPassword({
    email,
    otp,
    password,
  });
  if (error) return { error: mensajeDeErrorAuth(error) };
  return redirect(
    `/login?${new URLSearchParams({ contrasena: "cambiada", email })}`,
  );
}

export default function ResetPassword({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const enviando = useNavigation().state !== "idle";

  return (
    <PantallaDeAcceso titulo="Elegí una contraseña nueva">
      <p className={css({ mt: "4" })}>
        Si <strong>{loaderData.email}</strong> tiene una cuenta, le mandamos un
        código de 6 dígitos. Vence en 5 minutos.
      </p>
      <Form
        method="post"
        className={css({ mt: "6", display: "flex", flexDir: "column", gap: "4" })}
      >
        <CampoTexto
          etiqueta="Código"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          title="Los 6 dígitos del mail"
          required
          className={css({ "& input": { letterSpacing: "otp" } })}
        />
        <CampoContrasena
          etiqueta="Contraseña nueva (8 caracteres o más)"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
        />
        {actionData?.error && (
          <MensajeDeError>{actionData.error}</MensajeDeError>
        )}
        <Button
          type="submit"
          disabled={enviando}
          className={css({ display: "flex", w: "full" })}
        >
          {enviando ? "Guardando…" : "Cambiar la contraseña"}
        </Button>
      </Form>
      <p className={css({ mt: "6", textStyle: "detalle" })}>
        ¿No te llegó o venció?{" "}
        <Link
          to={`/forgot-password?${new URLSearchParams({ email: loaderData.email })}`}
          className={css({ textDecoration: "underline" })}
        >
          Pedí otro código
        </Link>
      </p>
    </PantallaDeAcceso>
  );
}
