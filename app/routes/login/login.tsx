import { Form, Link, redirect, useNavigation, useSearchParams } from "react-router";
import { css } from "styled-system/css";

import { Button } from "~/components/Button";
import { CampoContrasena, CampoTexto } from "~/components/Campo";
import { MensajeDeError } from "~/components/MensajeDeError";
import { PantallaDeAcceso } from "~/components/PantallaDeAcceso";
import { authClient } from "~/lib/auth-client";
import { mensajeDeErrorAuth, mensajeDeErrorGoogle } from "~/lib/errores-auth";
import { olvidarSesion, sesionContext } from "~/lib/sesion";

import type { Route } from "./+types/login";
import { GoogleSignInButton } from "./components/GoogleSignInButton";

export function meta() {
  return [{ title: "Iniciar sesión — Instituto Fibonacci" }];
}

// Con sesión iniciada no hay nada que hacer acá: `/home` elige el panel. La
// sesión la cargó el layout `spa.tsx`.
export async function clientLoader({ context }: Route.ClientLoaderArgs) {
  if (context.get(sesionContext)) throw redirect("/home");
  return null;
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");

  const { error } = await authClient.signIn.email({ email, password });
  if (error) {
    // La contraseña es correcta pero falta confirmar el email: se manda un
    // código nuevo (el del registro puede haber vencido) y se pide ahí.
    if (error.code === "EMAIL_NOT_VERIFIED") {
      await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "email-verification",
      });
      return redirect(`/verify-email?${new URLSearchParams({ email })}`);
    }
    return { error: mensajeDeErrorAuth(error) };
  }
  // La sesión guardada en memoria es la de antes de entrar.
  olvidarSesion();
  return redirect("/home");
}

export default function Login({ actionData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams();
  const enviando = useNavigation().state !== "idle";
  // Google vuelve acá con `?error=` si no pudo iniciar sesión.
  const errorDeGoogle = searchParams.get("error");
  const contrasenaCambiada = searchParams.get("contrasena") === "cambiada";

  return (
    <PantallaDeAcceso titulo="Iniciar sesión">
      {contrasenaCambiada && (
        <p role="status" className={css({ mt: "4" })}>
          Listo, cambiaste tu contraseña. Ya podés entrar con la nueva.
        </p>
      )}
      <GoogleSignInButton />
      {errorDeGoogle && (
        <MensajeDeError className={css({ mt: "4" })}>
          {mensajeDeErrorGoogle(errorDeGoogle)}
        </MensajeDeError>
      )}

      <p
        className={css({
          mt: "6",
          textAlign: "center",
          textStyle: "detalle",
        })}
      >
        o con tu email
      </p>
      <Form
        method="post"
        className={css({ mt: "4", display: "flex", flexDir: "column", gap: "4" })}
      >
        <CampoTexto
          etiqueta="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={searchParams.get("email") ?? undefined}
        />
        <CampoContrasena
          etiqueta="Contraseña"
          name="password"
          autoComplete="current-password"
          required
        />
        {actionData?.error && (
          <MensajeDeError>{actionData.error}</MensajeDeError>
        )}
        <Button
          type="submit"
          disabled={enviando}
          className={css({ display: "flex", w: "full" })}
        >
          {enviando ? "Entrando…" : "Iniciar sesión"}
        </Button>
      </Form>

      <div
        className={css({
          mt: "6",
          display: "flex",
          justifyContent: "space-between",
          gap: "4",
          flexWrap: "wrap",
          textStyle: "detalle",
        })}
      >
        <Link to="/forgot-password" className={css({ textDecoration: "underline" })}>
          ¿Olvidaste tu contraseña?
        </Link>
        <Link to="/signup" className={css({ textDecoration: "underline" })}>
          Crear cuenta
        </Link>
      </div>
    </PantallaDeAcceso>
  );
}
