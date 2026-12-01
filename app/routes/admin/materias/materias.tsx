import { useEffect, useRef, useState } from "react";
import { data, Form, useNavigation, useSubmit } from "react-router";
import { css } from "styled-system/css";

import { Button } from "~/components/Button";
import { api, controlarAcceso, mensajeDeError } from "~/lib/api";

import type { Route } from "./+types/materias";

export function meta() {
  return [{ title: "Materias — Instituto Fibonacci" }];
}

export async function clientLoader() {
  const res = await api.materias.$get();
  controlarAcceso(res);
  if (!res.ok) {
    throw data("No se pudieron cargar las materias", { status: res.status });
  }
  return res.json();
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "crear");

  if (intent === "crear") {
    const nombre = String(form.get("nombre") ?? "").trim();
    const res = await api.materias.$post({
      json: { nombre },
    });
    controlarAcceso(res);
    if (!res.ok) return { error: await mensajeDeError(res) };
    return { creada: (await res.json()).nombre };
  }

  if (intent === "renombrar") {
    const id = String(form.get("id") ?? "");
    const nombre = String(form.get("nombre") ?? "").trim();
    const res = await api.materias[":id"].$patch({
      param: { id },
      json: { nombre },
    });
    controlarAcceso(res);
    if (!res.ok) return { error: await mensajeDeError(res) };
    return { actualizada: true };
  }

  if (intent === "desactivar") {
    const id = String(form.get("id") ?? "");
    const res = await api.materias[":id"].$patch({
      param: { id },
      json: { activo: false },
    });
    controlarAcceso(res);
    if (!res.ok) return { error: await mensajeDeError(res) };
    return { desactivada: true };
  }

  return { error: "Acción no reconocida" };
}

export default function Materias({
  loaderData: materias,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation();
  const submit = useSubmit();
  const enviando = navigation.state === "submitting";
  const formRef = useRef<HTMLFormElement>(null);

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [borradorNombre, setBorradorNombre] = useState<string>("");

  useEffect(() => {
    if (actionData && "creada" in actionData) {
      formRef.current?.reset();
    }
    if (actionData && "actualizada" in actionData) {
      setEditandoId(null);
      setBorradorNombre("");
    }
  }, [actionData]);

  function iniciarEdicion(id: string, nombreActual: string) {
    setEditandoId(id);
    setBorradorNombre(nombreActual);
  }

  function guardarEdicion(id: string) {
    const limpio = borradorNombre.trim();
    if (!limpio) return;
    submit({ intent: "renombrar", id, nombre: limpio }, { method: "post" });
  }

  function desactivarMateria(id: string) {
    submit({ intent: "desactivar", id }, { method: "post" });
  }

  return (
    <main className={css({ maxW: "960px", mx: "auto", px: "6", py: "16" })}>
      <h1
        className={css({ fontSize: "3xl", fontWeight: "bold", color: "heading" })}
      >
        Materias
      </h1>

      <Form
        method="post"
        ref={formRef}
        className={css({ mt: "6", display: "flex", gap: "3", flexWrap: "wrap" })}
      >
        <input type="hidden" name="intent" value="crear" />
        <label htmlFor="nombre" className={css({ srOnly: true })}>
          Nombre de la materia
        </label>
        <input
          id="nombre"
          name="nombre"
          required
          maxLength={100}
          placeholder="Nombre de la materia"
          className={css({
            flex: "1",
            minW: "200px",
            px: "4",
            py: "2.5",
            rounded: "lg",
            borderWidth: "1px",
            borderColor: "border",
          })}
        />
        <Button
          type="submit"
          disabled={enviando}
          className={css({ display: "inline-flex" })}
        >
          {enviando ? "Guardando…" : "Agregar"}
        </Button>
      </Form>

      {actionData && "error" in actionData && (
        <p role="alert" className={css({ mt: "3", color: "danger" })}>
          {actionData.error}
        </p>
      )}
      {actionData && "creada" in actionData && (
        <p role="status" className={css({ mt: "3" })}>
          Se agregó «{actionData.creada}».
        </p>
      )}

      {materias.length === 0 ? (
        <p className={css({ mt: "8" })}>Todavía no hay materias.</p>
      ) : (
        <ul
          className={css({
            mt: "8",
            borderWidth: "1px",
            borderColor: "border",
            rounded: "lg",
          })}
        >
          {materias.map((m) => {
            const estaEditando = editandoId === m.id;

            return (
              <li
                key={m.id}
                className={css({
                  px: "4",
                  py: "3",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "3",
                  "&:not(:last-child)": {
                    borderBottomWidth: "1px",
                    borderColor: "border",
                  },
                })}
              >
                <div
                  className={css({
                    display: "flex",
                    alignItems: "center",
                    gap: "2.5",
                    flex: "1",
                  })}
                >
                  {estaEditando ? (
                    <input
                      type="text"
                      value={borradorNombre}
                      maxLength={100}
                      aria-label={`Editar nombre de ${m.nombre}`}
                      onChange={(e) => setBorradorNombre(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          guardarEdicion(m.id);
                        } else if (e.key === "Escape") {
                          setEditandoId(null);
                        }
                      }}
                      className={css({
                        px: "2.5",
                        py: "1",
                        rounded: "md",
                        borderWidth: "1px",
                        borderColor: "border",
                        flex: "1",
                        maxW: "360px",
                      })}
                    />
                  ) : (
                    <span>{m.nombre}</span>
                  )}

                  {!m.activo && (
                    <span className={css({ color: "text", fontSize: "sm" })}>
                      inactiva
                    </span>
                  )}
                </div>

                <div className={css({ display: "flex", gap: "1.5" })}>
                  {estaEditando ? (
                    <>
                      <button
                        type="button"
                        disabled={enviando}
                        onClick={() => guardarEdicion(m.id)}
                        aria-label="Guardar nombre"
                        title="Guardar nombre"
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
                        onClick={() => setEditandoId(null)}
                        aria-label="Cancelar edición"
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
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={enviando}
                        onClick={() => iniciarEdicion(m.id, m.nombre)}
                        aria-label={`Editar ${m.nombre}`}
                        title="Editar nombre"
                        className={css({
                          p: "1.5",
                          rounded: "md",
                          borderWidth: "1px",
                          borderColor: "border",
                          cursor: "pointer",
                        })}
                      >
                        {/* Ícono lápiz */}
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

                      {m.activo && (
                        <button
                          type="button"
                          disabled={enviando}
                          onClick={() => desactivarMateria(m.id)}
                          aria-label={`Desactivar ${m.nombre}`}
                          title="Desactivar materia"
                          className={css({
                            p: "1.5",
                            rounded: "md",
                            borderWidth: "1px",
                            borderColor: "border",
                            color: "danger",
                            cursor: "pointer",
                          })}
                        >
                          {/* Ícono papelera */}
                          <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            aria-hidden="true"
                          >
                            <path d="M3 6h18" />
                            <path d="M8 6V4h8v2" />
                            <path d="M19 6l-1 14H6L5 6" />
                          </svg>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}