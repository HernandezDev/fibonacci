import { Button } from "~/components/Button";
import { useSeleccion } from "~/lib/seleccion-contexto";
import type { TurnoSeleccionado } from "~/lib/seleccion";

export function BotonElegirTurno({
  turno,
}: {
  turno: TurnoSeleccionado;
}) {
  const { agregar, contiene, quitar, seSuperpone } = useSeleccion();
  const elegido = contiene(turno);
  const superpuesto = !elegido && seSuperpone(turno);

  return (
    <Button
      variant={elegido ? "secondary" : "primary"}
      disabled={superpuesto}
      onClick={() => (elegido ? quitar(turno) : agregar(turno))}
    >
      {elegido
        ? "Quitar selección"
        : superpuesto
          ? "Se superpone"
          : "Seleccionar"}
    </Button>
  );
}
