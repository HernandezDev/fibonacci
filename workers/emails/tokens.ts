import { type Color, formatHex, formatRgb, parse } from "culori";

import { token } from "../../styled-system/tokens";
import { semanticBase } from "../../styled-system/tokens/semantic-base";

// El tipo de los tokens, sacado de `token.var` y no importado de
// `styled-system/types/tokens`: ese archivo es solo un `.d.ts`, y la vista
// previa de React Email (`email dev`) sigue también los `import type` y no lo
// encuentra.
export type Token = Parameters<typeof token.var>[0];

// Lo que acepta `emailToken`: cualquier token salvo los espaciados negativos
// (Gmail y Outlook ignoran los márgenes negativos), o un color con opacidad
// ("colors.heading/20", como `css({ color: "heading/20" })` en la app). Solo
// los colores aceptan `/NN`. TypeScript no puede limitar el número a 0–100:
// eso se revisa al ejecutar.
type ColorToken = Extract<Token, `colors.${string}`>;
export type TokenDeMail =
  | Exclude<Token, `spacing.-${string}`>
  | `${ColorToken}/${number}`;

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
const formatoDeMail = (color: Color) =>
  color.alpha !== undefined && color.alpha < 1 ? formatRgb(color) : formatHex(color);

const coloresDeMail = (v: string) =>
  v.replace(/\b(?:oklch|oklab|lch|lab|color|rgba?)\([^)]*\)|#[0-9a-f]{3,8}\b/gi, (c) => {
    const color = parse(c);
    return color ? formatoDeMail(color) : c;
  });

// El color de `ref` con `pct` % de opacidad, en `rgba()` con comas.
function conOpacidad(ref: string, pct: string, cadena: string[]) {
  if (!/^\d+$/.test(pct) || Number(pct) > 100) {
    throw new Error(`emailToken: la opacidad de "${ref}/${pct}" tiene que ser un entero de 0 a 100`);
  }
  const color = parse(resolver(ref, cadena));
  if (!color) throw new Error(`emailToken: "${ref}" no es un color`);
  return formatoDeMail({ ...color, alpha: Number(pct) / 100 });
}

/** Cualquier token de Panda (común o semántico), o un color con `/NN` → valor listo para usar en un mail. */
export function emailToken(path: TokenDeMail): string {
  return resolver(path, []);
}

// Resuelve las referencias a otros tokens llamándose a sí misma. `cadena` son
// los tokens que se están resolviendo: si uno se repite, es una referencia
// circular (`a` → `{colors.b}` → `{colors.a}`) y sin este control la
// recursión terminaría en un "Maximum call stack size exceeded" que no dice
// qué token lo causó.
function resolver(path: string, cadena: string[]): string {
  if (cadena.includes(path)) {
    throw new Error(`emailToken: referencia circular: ${[...cadena, path].join(" → ")}`);
  }
  const siguiente = [...cadena, path];

  // "colors.heading/20": el color con 20 % de opacidad.
  const transparente = /^([^/]+)\/(.+)$/.exec(path);
  if (transparente) return conOpacidad(transparente[1], transparente[2], siguiente);

  let value: string | undefined = token(path as Token);

  // Los semantic tokens vienen como var(--...): usamos su valor base (modo claro)
  if (!value || value.includes("var(")) value = semanticBase[path];
  if (!value) {
    // Los espaciados negativos del preset (`spacing.-1`) son `calc(var(...) * -1)`.
    // No se resuelven a propósito: según caniemail, Gmail y Outlook ignoran
    // los márgenes negativos. `TokenDeMail` ya los rechaza; esto cubre los
    // que lleguen como referencia dentro de otro token o con un `as`.
    if (/^spacing\.-/.test(path)) {
      throw new Error(`emailToken: "${path}" es un margen negativo: Gmail y Outlook no los soportan en los mails`);
    }
    throw new Error(`emailToken: no se pudo resolver "${path}"`);
  }

  // {colors.white/70}: el color de la referencia con 70 % de opacidad.
  value = value.replace(/\{([^}/]+)\/([^}]+)\}/g, (_, ref: string, pct: string) => conOpacidad(ref, pct, siguiente));
  // Resolver referencias tipo {colors.gray.200}
  value = value.replace(/\{([^}]+)\}/g, (_, ref: string) => resolver(ref, siguiente));

  const out = coloresDeMail(remToPx(value));
  if (out.includes("var(")) throw new Error(`emailToken: "${path}" quedó como variable CSS (${out})`);
  return out;
}

/** Varios tokens → un valor compuesto, ej. padding: "8px 16px". Acepta 0 para lados vacíos. */
export function emailTokens(...paths: [TokenDeMail | 0, ...(TokenDeMail | 0)[]]): string {
  return paths.map((p) => (p === 0 ? "0" : emailToken(p))).join(" ");
}
