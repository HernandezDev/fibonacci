import { GoogleLogoIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { css } from "styled-system/css";

import { Button } from "~/components/Button";
import { MensajeDeError } from "~/components/MensajeDeError";
import { authClient } from "~/lib/auth-client";

// Con Google no hay diferencia entre registrarse e iniciar sesión: si la cuenta
// no existe, Better Auth la crea (con el rol `alumno`).
export function GoogleSignInButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setPending(true);
    setError(null);
    // Si sale bien, el navegador se va a Google y vuelve a `/home`. Si Google
    // no puede iniciar la sesión, vuelve a `/login` con `?error=`.
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/home",
      errorCallbackURL: "/login",
    });
    if (error) {
      setError("No se pudo iniciar sesión con Google. Probá de nuevo.");
      setPending(false);
    }
  }

  return (
    <div className={css({ mt: "6" })}>
      <Button
        onClick={signIn}
        disabled={pending}
        className={css({
          display: "flex",
          w: "full",
          justifyContent: "center",
          gap: "2",
        })}
      >
        <GoogleLogoIcon size={20} weight="bold" />
        Continuar con Google
      </Button>
      {error && (
        <MensajeDeError className={css({ mt: "4" })}>{error}</MensajeDeError>
      )}
    </div>
  );
}
