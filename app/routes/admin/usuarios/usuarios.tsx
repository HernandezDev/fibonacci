import { useEffect, useState } from "react";
import { data, Link, useNavigation, useSearchParams, useSubmit } from "react-router";
import { css } from "styled-system/css";

import { api, controlarAcceso, mensajeDeError } from "~/lib/api";

import type { Route } from "./+types/usuarios";

type RolEditable = "alumno" | "profesor";

const ROLES_EDITABLES: RolEditable[] = ["alumno", "profesor"];

export function meta() {
  return [{ title: "Usuarios — Instituto Fibonacci" }];
}

function parsearPagina(valor: string | null): number {
  const n = Number(valor);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

function parsearRoles(role: string | null): string[] {
  if (!role) return [];
  return Array.from(
    new Set(
      role
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean),
    ),
  );
}

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const url = new URL(request.url);
  const page = parsearPagina(url.searchParams.get("page"));

  const res = await api.usuarios.$get({
    query: { page: String(page) },
  });
  controlarAcceso(res);
  if (!res.ok) {
    throw data("No se pudieron cargar los usuarios", { status: res.status });
  }
  return res.json();
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");

  if (intent === "actualizarRoles") {
    const id = String(form.get("id") ?? "");
    const rolesRaw = String(form.get("roles") ?? "");
    const roles = rolesRaw
      .split(",")
      .map((r) => r.trim())
      .filter((r): r is RolEditable =>
        (ROLES_EDITABLES as string[]).includes(r),
      );

    if (roles.length === 0) {
      return { error: "El usuario debe mantener al menos un rol." };
    }

    const res = await api.usuarios[":id"].$patch({
      param: { id },
      json: { roles },
    });
    controlarAcceso(res);
    if (!res.ok) {
      return { error: await mensajeDeError(res) };
    }
    return { actualizado: true };
  }

  return { error: "Acción no reconocida" };
}

export default function Usuarios({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const [searchParams] = useSearchParams();
  const navigation = useNavigation();
  const submit = useSubmit();

  const enviando = navigation.state === "submitting";
  const paginaActual = parsearPagina(searchParams.get("page"));
  const usuarios = loaderData.items;
  const haySiguiente = loaderData.haySiguiente;

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [borradorRoles, setBorradorRoles] = useState<RolEditable[]>([]);
  const [esAdminFila, setEsAdminFila] = useState<boolean>(false);

  useEffect(() => {
    if (actionData && "actualizado" in actionData && actionData.actualizado) {
      setEditandoId(null);
      setBorradorRoles([]);
      setEsAdminFila(false);
    }
  }, [actionData]);

  function iniciarEdicion(id: string, roleActual: string | null) {
    const actuales = parsearRoles(roleActual);
    const tieneAdmin = actuales.includes("admin");
    const editablesIniciales = actuales.filter((r): r is RolEditable =>
      (ROLES_EDITABLES as string[]).includes(r),
    );

    setEditandoId(id);
    setEsAdminFila(tieneAdmin);
    setBorradorRoles(
      editablesIniciales.length > 0 ? editablesIniciales : ["alumno"],
    );
  }

  function cancelarEdicion() {
    setEditandoId(null);
    setBorradorRoles([]);
    setEsAdminFila(false);
  }

  function alternarRol(rol: RolEditable, marcado: boolean) {
    setBorradorRoles((prev) => {
      if (marcado) {
        return prev.includes(rol) ? prev : [...prev, rol];
      }
      if (prev.length <= 1) return prev;
      return prev.filter((r) => r !== rol);
    });
  }

  function guardarRoles(id: string) {
    if (borradorRoles.length === 0) return;
    submit(
      {
        intent: "actualizarRoles",
        id,
        roles: borradorRoles.join(","),
      },
      { method: "post" },
    );
  }

  return (
    <main className={css({ maxW: "960px", mx: "auto", px: "4", py: "12" })}>
      <h1
        className={css({ fontSize: "3xl", fontWeight: "bold", color: "heading" })}
      >
        Usuarios
      </h1>

      {actionData && "error" in actionData && (
        <p role="alert" className={css({ mt: "4", color: "danger" })}>
          {actionData.error}
        </p>
      )}

      {usuarios.length === 0 ? (
        <p className={css({ mt: "8" })}>No hay usuarios para mostrar.</p>
      ) : (
        <>
          <div
            className={css({
              mt: "8",
              borderWidth: "1px",
              borderColor: "border",
              rounded: "lg",
              overflowX: "auto",
            })}
          >
            <table
              className={css({
                w: "full",
                borderCollapse: "collapse",
                textAlign: "left",
              })}
            >
              <thead>
                <tr
                  className={css({
                    borderBottomWidth: "1px",
                    borderColor: "border",
                    fontSize: "sm",
                    color: "text",
                  })}
                >
                  <th className={css({ px: "4", py: "3", fontWeight: "semibold" })}>
                    Usuario
                  </th>
                  <th className={css({ px: "4", py: "3", fontWeight: "semibold" })}>
                    Rol
                  </th>
                  <th
                    className={css({
                      px: "4",
                      py: "3",
                      fontWeight: "semibold",
                      textAlign: "right",
                    })}
                  >
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => {
                  const estaEditando = editandoId === u.id;
                  const rolesActivos = parsearRoles(u.role);

                  return (
                    <tr
                      key={u.id}
                      className={css({
                        "&:not(:last-child)": {
                          borderBottomWidth: "1px",
                          borderColor: "border",
                        },
                      })}
                    >
                      <td className={css({ px: "4", py: "3" })}>
                        <div
                          className={css({
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.5",
                          })}
                        >
                          <span className={css({ fontWeight: "medium" })}>
                            {u.nombre}
                          </span>
                          <span
                            className={css({
                              fontSize: "sm",
                              color: "text",
                              wordBreak: "break-word",
                            })}
                          >
                            {u.email}
                          </span>
                        </div>
                      </td>
                      <td className={css({ px: "4", py: "3" })}>
                        {estaEditando ? (
                          <div
                            className={css({
                              display: "flex",
                              alignItems: "center",
                              gap: "3",
                              flexWrap: "wrap",
                            })}
                          >
                            {ROLES_EDITABLES.map((rol) => {
                              const checked = borradorRoles.includes(rol);
                              const esElUnicoActivo =
                                checked && borradorRoles.length === 1;

                              return (
                                <label
                                  key={rol}
                                  className={css({
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "1.5",
                                    fontSize: "sm",
                                    cursor:
                                      esElUnicoActivo || enviando
                                        ? "not-allowed"
                                        : "pointer",
                                  })}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={esElUnicoActivo || enviando}
                                    onChange={(e) =>
                                      alternarRol(rol, e.target.checked)
                                    }
                                  />
                                  <span>{rol}</span>
                                </label>
                              );
                            })}

                            <label
                              title="El rol admin no se modifica desde esta vista"
                              className={css({
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "1.5",
                                fontSize: "sm",
                                opacity: "0.65",
                                cursor: "not-allowed",
                              })}
                            >
                              <input
                                type="checkbox"
                                checked={esAdminFila}
                                disabled
                              />
                              <span>admin</span>
                            </label>
                          </div>
                        ) : rolesActivos.length === 0 ? (
                          <span
                            className={css({
                              display: "inline-block",
                              fontSize: "sm",
                              px: "2.5",
                              py: "1",
                              rounded: "md",
                              borderWidth: "1px",
                              borderColor: "border",
                            })}
                          >
                            sin rol
                          </span>
                        ) : (
                          <div
                            className={css({
                              display: "flex",
                              gap: "1.5",
                              flexWrap: "wrap",
                            })}
                          >
                            {rolesActivos.map((rol) => (
                              <span
                                key={rol}
                                className={css({
                                  display: "inline-block",
                                  fontSize: "sm",
                                  px: "2.5",
                                  py: "1",
                                  rounded: "md",
                                  borderWidth: "1px",
                                  borderColor: "border",
                                })}
                              >
                                {rol}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td
                        className={css({
                          px: "4",
                          py: "3",
                          whiteSpace: "nowrap",
                          textAlign: "right",
                        })}
                      >
                        {estaEditando ? (
                          <div
                            className={css({
                              display: "inline-flex",
                              gap: "1.5",
                            })}
                          >
                            <button
                              type="button"
                              disabled={enviando || borradorRoles.length === 0}
                              onClick={() => guardarRoles(u.id)}
                              aria-label="Guardar roles"
                              title="Guardar roles"
                              className={css({
                                p: "1.5",
                                rounded: "md",
                                borderWidth: "1px",
                                borderColor: "border",
                                cursor: "pointer",
                              })}
                            >
                              ✓
                            </button>
                            <button
                              type="button"
                              disabled={enviando}
                              onClick={cancelarEdicion}
                              aria-label="Cancelar edición de roles"
                              title="Cancelar"
                              className={css({
                                p: "1.5",
                                rounded: "md",
                                borderWidth: "1px",
                                borderColor: "border",
                                cursor: "pointer",
                              })}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={enviando}
                            onClick={() => iniciarEdicion(u.id, u.role)}
                            aria-label={`Editar roles de ${u.nombre}`}
                            title="Editar roles"
                            className={css({
                              p: "1.5",
                              rounded: "md",
                              borderWidth: "1px",
                              borderColor: "border",
                              cursor: "pointer",
                            })}
                          >
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              aria-hidden="true"
                            >
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
                            </svg>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <nav
            aria-label="Paginación de usuarios"
            className={css({
              mt: "6",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            })}
          >
            {paginaActual > 1 ? (
              <Link
                to={`?page=${paginaActual - 1}`}
                className={css({
                  px: "4",
                  py: "2",
                  rounded: "lg",
                  borderWidth: "1px",
                  borderColor: "border",
                })}
              >
                Anterior
              </Link>
            ) : (
              <span />
            )}

            <span className={css({ fontSize: "sm", color: "text" })}>
              Página {paginaActual}
            </span>

            {haySiguiente ? (
              <Link
                to={`?page=${paginaActual + 1}`}
                className={css({
                  px: "4",
                  py: "2",
                  rounded: "lg",
                  borderWidth: "1px",
                  borderColor: "border",
                })}
              >
                Siguiente
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </>
      )}
    </main>
  );
}