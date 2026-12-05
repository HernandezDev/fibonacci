import { Form, Link, redirect, useNavigation } from "react-router";
import { css } from "styled-system/css";

import { Button } from "~/components/Button";
import { CampoTexto } from "~/components/Campo";
import { MensajeDeError } from "~/components/MensajeDeError";
import { PantallaDeAcceso } from "~/components/PantallaDeAcceso";
import { authClient } from "~/lib/auth-client";
import { mensajeDeErrorAuth } from "~/lib/errores-auth";
import { olvidarSesion, sesionContext } from "~/lib/sesion";

import type { Route } from "./+types/verify-email";

export function meta() {
  return [{ title: "Confirmar el email — Instituto Fibonacci" }];
}

// El email viene en la URL (`?email=`), desde el registro o el login. Sin él no
// hay a quién confirmar: vuelve al registro.
export async function clientLoader({
  context,
  request,
}: Route.ClientLoaderArgs) {
  if (context.get(sesionContext)) throw redirect("/home");
  const email = new URL(request.url).searchParams.get("email");
  if (!email) throw redirect("/signup");
  return { email };
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const email = new URL(request.url).searchParams.get("email") ?? "";
  const form = await request.formData();

  if (form.get("intent") === "reenviar") {
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "email-verification",
    });
    if (error) return { error: mensajeDeErrorAuth(error) };
    return { aviso: "Te mandamos un código nuevo." };
  }

  const otp = String(form.get("otp") ?? "").trim();
  // Con el código correcto el servidor confirma el email e inicia la sesión.
  const { error } = await authClient.emailOtp.verifyEmail({ email, otp });
  if (error) return { error: mensajeDeErrorAuth(error) };
  olvidarSesion();
  return redirect("/home");
}

export default function VerifyEmail({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation();
  const enviando = navigation.state !== "idle";
  const reenviando = navigation.formData?.get("intent") === "reenviar";

  return (
    <PantallaDeAcceso titulo="Confirmá tu email">
      <p className={css({ mt: "4" })}>
        Te mandamos un código de 6 dígitos a <strong>{loaderData.email}</strong>.
        Vence en 5 minutos.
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
        {actionData && "error" in actionData && (
          <MensajeDeError>{actionData.error}</MensajeDeError>
        )}
        {actionData && "aviso" in actionData && (
          <p role="status">{actionData.aviso}</p>
        )}
        <Button
          type="submit"
          disabled={enviando}
          className={css({ display: "flex", w: "full" })}
        >
          {enviando && !reenviando ? "Confirmando…" : "Confirmar"}
        </Button>
        {/* `formNoValidate`: reenviar no necesita el código. */}
        <Button
          type="submit"
          name="intent"
          value="reenviar"
          variant="secondary"
          formNoValidate
          disabled={enviando}
          className={css({ display: "flex", w: "full" })}
        >
          {reenviando ? "Enviando…" : "Reenviar código"}
        </Button>
      </Form>
      <p className={css({ mt: "6", textStyle: "detalle" })}>
        Si no te llega, revisá el correo no deseado. Si ya tenías una cuenta
        con este email, no te mandamos nada:{" "}
        <Link to="/login" className={css({ textDecoration: "underline" })}>
          iniciá sesión
        </Link>{" "}
        o{" "}
        <Link
          to={`/forgot-password?${new URLSearchParams({ email: loaderData.email })}`}
          className={css({ textDecoration: "underline" })}
        >
          recuperá la contraseña
        </Link>
        .
      </p>
    </PantallaDeAcceso>
  );
}
