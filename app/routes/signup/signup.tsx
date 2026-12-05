import { Form, Link, redirect, useNavigation } from "react-router";
import { css } from "styled-system/css";

import { Button } from "~/components/Button";
import { CampoContrasena, CampoTexto } from "~/components/Campo";
import { MensajeDeError } from "~/components/MensajeDeError";
import { PantallaDeAcceso } from "~/components/PantallaDeAcceso";
import { authClient } from "~/lib/auth-client";
import { mensajeDeErrorAuth } from "~/lib/errores-auth";
import { sesionContext } from "~/lib/sesion";

import type { Route } from "./+types/signup";

export function meta() {
  return [{ title: "Crear cuenta — Instituto Fibonacci" }];
}

export async function clientLoader({ context }: Route.ClientLoaderArgs) {
  if (context.get(sesionContext)) throw redirect("/home");
  return null;
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");

  // Con un email que ya tiene cuenta, el servidor responde igual que con uno
  // nuevo (no dice si existe): en los dos casos se sigue a la pantalla del
  // código, que lo aclara.
  const { error } = await authClient.signUp.email({ name, email, password });
  if (error) return { error: mensajeDeErrorAuth(error) };
  return redirect(`/verify-email?${new URLSearchParams({ email })}`);
}

export default function Signup({ actionData }: Route.ComponentProps) {
  const enviando = useNavigation().state !== "idle";

  return (
    <PantallaDeAcceso titulo="Crear cuenta">
      <Form
        method="post"
        className={css({ mt: "6", display: "flex", flexDir: "column", gap: "4" })}
      >
        <CampoTexto
          etiqueta="Nombre"
          name="name"
          autoComplete="name"
          required
          maxLength={100}
        />
        <CampoTexto
          etiqueta="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
        <CampoContrasena
          etiqueta="Contraseña (8 caracteres o más)"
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
          {enviando ? "Creando…" : "Crear cuenta"}
        </Button>
      </Form>
      <p className={css({ mt: "6", textStyle: "detalle" })}>
        ¿Ya tenés cuenta?{" "}
        <Link to="/login" className={css({ textDecoration: "underline" })}>
          Iniciá sesión
        </Link>
      </p>
    </PantallaDeAcceso>
  );
}
