import { definePlugin } from "@pandacss/dev";

// Plugin de Panda para los mails (ver `workers/emails/tokens.ts`): en el
// CSS, los semantic tokens son variables (`var(--colors-bg)`), que los
// clientes de correo no entienden. Este plugin guarda su valor base (modo
// claro, sin condiciones) en `styled-system/tokens/semantic-base.js`.

type Node = { value?: unknown; [key: string]: unknown };

/** Toma el valor "base" (modo claro, sin condiciones) de un semantic token. */
function baseOf(value: unknown): string | undefined {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value && typeof value === "object" && "base" in value) return baseOf((value as { base: unknown }).base);
  return undefined;
}

/** Recorre semanticTokens y arma { "colors.bg.surface": "{colors.white}", ... } */
function flatten(node: Node, path: string[], out: Record<string, string>) {
  if ("value" in node) {
    const base = baseOf(node.value);
    if (base !== undefined) out[path.join(".")] = base;
  }
  for (const [key, child] of Object.entries(node)) {
    if (key === "value" || key === "description" || key === "type") continue;
    if (child && typeof child === "object") flatten(child as Node, key === "DEFAULT" ? path : [...path, key], out);
  }
}

/** Genera styled-system/tokens/semantic-base.js con los valores base de los semantic tokens. */
export const semanticBasePlugin = () => {
  let semantic: Node = {};
  return definePlugin({
    name: "semantic-base",
    hooks: {
      "config:resolved": ({ config }) => {
        semantic = (config.theme?.semanticTokens ?? {}) as Node;
      },
      "codegen:prepare": ({ artifacts }) => {
        const base: Record<string, string> = {};
        flatten(semantic, [], base);
        artifacts.push({
          id: "semantic-base",
          files: [
            { path: "tokens/semantic-base.js", code: `export const semanticBase = ${JSON.stringify(base, null, 2)}\n`, dependencies: [] },
            { path: "tokens/semantic-base.d.ts", code: `export declare const semanticBase: Record<string, string>\n`, dependencies: [] },
          ],
        });
        return artifacts;
      },
    },
  });
};
