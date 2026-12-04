import { formatHex, formatRgb, parse } from "culori";

import { token } from "../../styled-system/tokens";
import { semanticBase } from "../../styled-system/tokens/semantic-base";

// El tipo de los tokens, sacado de `token.var` y no importado de
// `styled-system/types/tokens`: ese archivo es solo un `.d.ts`, y la vista
// previa de React Email (`email dev`) sigue también los `import type` y no lo
// encuentra.
export type Token = Parameters<typeof token.var>[0];

// Tokens de Panda como valores para los estilos en línea de los mails. Los
// clientes de correo no entienden variables CSS, `rem` ni los colores
// modernos: Gmail, Outlook y Yahoo no soportan `oklch()` (en Gmail, un estilo
// en línea con `oklch()` borra todos los estilos del elemento; datos de
// caniemail.com). Panda v2 da los colores de su paleta en `oklch()`.

const remToPx = (v: string) =>
  v.replace(/(-?\d*\.?\d+)rem\b/g, (_, n: string) => `${parseFloat(n) * 16}px`);

// Hex si es opaco; si tiene transparencia, `rgba()` con comas: Gmail descarta
// el estilo entero con la sintaxis de espacios (`rgb(0 0 0 / 0.5)`). Outlook
// clásico de Windows no soporta `rgba()`: ahí ese color se ignora.
const aColorDeMail = (c: string) => {
  const color = parse(c);
  if (!color) return c;
  return color.alpha !== undefined && color.alpha < 1 ? formatRgb(color) : formatHex(color);
};

const coloresDeMail = (v: string) =>
  v.replace(/\b(?:oklch|oklab|lch|lab|color|rgba?)\([^)]*\)|#[0-9a-f]{3,8}\b/gi, aColorDeMail);

/** Cualquier token de Panda (común o semántico) → valor listo para usar en un mail. */
export function emailToken(path: Token): string {
  let value: string | undefined = token(path);

  // Los semantic tokens vienen como var(--...): usamos su valor base (modo claro)
  if (!value || value.includes("var(")) value = semanticBase[path];
  if (!value) throw new Error(`emailToken: no se pudo resolver "${path}"`);

  // {colors.white/70}: el color de la referencia con 70 % de opacidad.
  value = value.replace(/\{([^}/]+)\/(\d+)\}/g, (_, ref: string, pct: string) => {
    const color = parse(emailToken(ref as Token));
    if (!color) throw new Error(`emailToken: "${ref}" no es un color`);
    return formatRgb({ ...color, alpha: Number(pct) / 100 });
  });
  // Resolver referencias tipo {colors.gray.200}
  value = value.replace(/\{([^}]+)\}/g, (_, ref: string) => emailToken(ref as Token));

  const out = coloresDeMail(remToPx(value));
  if (out.includes("var(")) throw new Error(`emailToken: "${path}" quedó como variable CSS (${out})`);
  return out;
}

/** Varios tokens → un valor compuesto, ej. padding: "8px 16px". Acepta 0 para lados vacíos. */
export function emailTokens(...paths: [Token | 0, ...(Token | 0)[]]): string {
  return paths.map((p) => (p === 0 ? "0" : emailToken(p))).join(" ");
}
