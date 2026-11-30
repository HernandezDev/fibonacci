import {
  createContext,
  type ReactNode,
  useContext,
  useCallback,
  useMemo,
  useState,
} from "react";

import {
  claveDeTurno,
  motivoParaAgregar,
  normalizarSeleccion,
  turnosSeSuperponen,
  type TurnoSeleccionado,
} from "./seleccion";

type Seleccion = {
  turnos: TurnoSeleccionado[];
  cantidad: number;
  agregar: (turno: TurnoSeleccionado) => boolean;
  contiene: (turno: TurnoSeleccionado) => boolean;
  seSuperpone: (turno: TurnoSeleccionado) => boolean;
  quitar: (turno: TurnoSeleccionado) => void;
  descartar: () => void;
};

const SeleccionContext = createContext<Seleccion | null>(null);
const PREFIJO_STORAGE = "fibonacci:seleccion:";

function claveDeUsuario(usuarioId: string) {
  return `${PREFIJO_STORAGE}${usuarioId}`;
}

function cargarSeleccion(usuarioId: string | undefined) {
  if (!usuarioId || typeof window === "undefined") return [];

  const clave = claveDeUsuario(usuarioId);
  const valor = window.localStorage.getItem(clave);
  if (valor === null) return [];

  let guardado: unknown;
  try {
    guardado = JSON.parse(valor);
  } catch {
    window.localStorage.removeItem(clave);
    return [];
  }
  return normalizarSeleccion(guardado);
}

export function SeleccionProvider({
  usuarioId,
  children,
}: {
  usuarioId: string | undefined;
  children: ReactNode;
}) {
  const [turnos, setTurnos] = useState(() => cargarSeleccion(usuarioId));

  const guardar = useCallback((siguiente: TurnoSeleccionado[]) => {
    if (usuarioId) {
      window.localStorage.setItem(
        claveDeUsuario(usuarioId),
        JSON.stringify(siguiente),
      );
    }
    setTurnos(siguiente);
  }, [usuarioId]);

  const agregar = useCallback((turno: TurnoSeleccionado) => {
    if (!usuarioId || motivoParaAgregar(turno, turnos)) return false;
    guardar([...turnos, turno]);
    return true;
  }, [guardar, turnos, usuarioId]);

  const contiene = useCallback((turno: TurnoSeleccionado) => {
    return turnos.some(
      (elegido) => claveDeTurno(elegido) === claveDeTurno(turno),
    );
  }, [turnos]);

  const seSuperpone = useCallback((turno: TurnoSeleccionado) => {
    return turnos.some(
      (elegido) =>
        claveDeTurno(elegido) !== claveDeTurno(turno) &&
        turnosSeSuperponen(turno, elegido),
    );
  }, [turnos]);

  const quitar = useCallback((turno: TurnoSeleccionado) => {
    guardar(
      turnos.filter(
        (elegido) => claveDeTurno(elegido) !== claveDeTurno(turno),
      ),
    );
  }, [guardar, turnos]);

  const descartar = useCallback(() => {
    if (usuarioId) window.localStorage.removeItem(claveDeUsuario(usuarioId));
    setTurnos([]);
  }, [usuarioId]);

  const valor = useMemo(
    () => ({
      turnos,
      cantidad: turnos.length,
      agregar,
      contiene,
      seSuperpone,
      quitar,
      descartar,
    }),
    [agregar, contiene, descartar, quitar, seSuperpone, turnos],
  );

  return (
    <SeleccionContext.Provider value={valor}>{children}</SeleccionContext.Provider>
  );
}

export function useSeleccion() {
  const valor = useContext(SeleccionContext);
  if (!valor) {
    throw new Error(
      "useSeleccion() tiene que usarse dentro de <SeleccionProvider>.",
    );
  }
  return valor;
}
