// Envío de mails con Cloudflare Email Service (binding `EMAIL`, ver
// wrangler.jsonc). El remitente tiene que ser de un dominio habilitado para
// enviar: hoy, fibonacci.com.ar.
const REMITENTE = {
  email: "no-responder@fibonacci.com.ar",
  name: "Instituto Fibonacci",
};

type Mail = {
  para: string;
  asunto: string;
  // Siempre las dos versiones: algunos clientes muestran solo el texto, y
  // mandar solo HTML empeora la puntuación de spam.
  html: string;
  texto: string;
};

// Devuelve el `messageId`. Si Cloudflare rechaza el mail, lanza un `Error` con
// `code` (por ejemplo `E_RECIPIENT_PLAN_RESTRICTED`: en Workers Free solo se
// puede enviar a direcciones verificadas en la cuenta).
export async function enviarMail(env: Env, { para, asunto, html, texto }: Mail) {
  const { messageId } = await env.EMAIL.send({
    from: REMITENTE,
    to: para,
    subject: asunto,
    html,
    text: texto,
  });
  return messageId;
}
