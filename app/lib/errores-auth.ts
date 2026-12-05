import type { Auth } from "../../workers/auth"; // import type, nunca valores

// Los errores de Better Auth, en español, para las pantallas de acceso. Se
// traducen por `code` (no por el texto de `message`, que puede cambiar entre
// versiones). Algunos códigos no están a propósito: `USER_ALREADY_EXISTS` y
// `USER_NOT_FOUND` dirían si un email tiene cuenta, y el servidor está
// configurado para no devolverlos en el registro ni en la recuperación.
type CodigoDeError = keyof Auth["$ERROR_CODES"];

const MENSAJES = {
  INVALID_EMAIL: "El email no es válido.",
  INVALID_EMAIL_OR_PASSWORD: "El email o la contraseña no son correctos.",
  EMAIL_NOT_VERIFIED: "Confirmá tu email con el código que te mandamos.",
  PASSWORD_TOO_SHORT: "La contraseña tiene que tener al menos 8 caracteres.",
  PASSWORD_TOO_LONG: "La contraseña puede tener hasta 128 caracteres.",
  INVALID_OTP: "El código no es correcto.",
  OTP_EXPIRED: "El código venció. Pedí uno nuevo.",
  TOO_MANY_ATTEMPTS: "Demasiados intentos con este código. Pedí uno nuevo.",
} satisfies Partial<Record<CodigoDeError, string>>;

const GENERICO = "No se pudo completar. Probá de nuevo.";

// Lo que devuelve `authClient` en `error`.
type ErrorDeAuth = { code?: string; status: number };

export function mensajeDeErrorAuth(error: ErrorDeAuth) {
  // El rate limit responde 429 sin `code`.
  if (error.status === 429) {
    return "Demasiados intentos. Esperá un minuto y probá de nuevo.";
  }
  const { code } = error;
  if (code && Object.hasOwn(MENSAJES, code)) {
    return MENSAJES[code as keyof typeof MENSAJES];
  }
  return GENERICO;
}

// Errores del inicio de sesión con Google: vuelven a `/login` como `?error=`
// (`errorCallbackURL`), no como respuesta de `authClient`.
export function mensajeDeErrorGoogle(error: string) {
  // Ya hay una cuenta con ese email, creada con contraseña y sin verificar:
  // Better Auth no la vincula con Google para que nadie tome una cuenta ajena.
  // Recuperar la contraseña verifica el email y después Google entra.
  if (error === "account_not_linked") {
    return "Ya hay una cuenta con este email. Si es tuya, recuperá la contraseña para entrar; después vas a poder usar Google.";
  }
  return "No se pudo iniciar sesión con Google. Probá de nuevo.";
}
