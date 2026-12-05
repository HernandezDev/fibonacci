import { useEffect, useId, useRef } from "react";
import type { MouseEvent, ReactNode } from "react";
import { XIcon } from "@phosphor-icons/react/ssr";
import { NavLink } from "react-router";

import { Button } from "~/components/Button";
import { menuLateralStyles } from "./menu-lateral.styles";

/* -------------------------------------------------------------------------- */
/* 2. TIPOS (la API pública del componente)                                   */
/* -------------------------------------------------------------------------- */

/** Una entrada del menú: texto, ícono opcional y ruta de destino. */
export type DrawerSection = {
  label: string;
  to: string; // ruta de React Router, ej: "/profesor/disponibilidad"
  icon?: ReactNode;
};

type DrawerProps = {
  /** Estado controlado por el padre: ¿está abierto? */
  open: boolean;
  /** El padre lo implementa como () => setOpen(false) */
  onClose: () => void;
  /** Texto del header; también es el nombre accesible del dialog */
  title?: string;
  /** Lista de secciones de navegación (opcional) */
  sections?: DrawerSection[];
  /** Contenido libre (opcional); se muestra debajo de las secciones */
  children?: ReactNode;
};

/* -------------------------------------------------------------------------- */
/* 3. COMPONENTE                                                              */
/* -------------------------------------------------------------------------- */

export function Drawer({ open, onClose, title = "Menú", sections, children }: DrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId(); // id único para aria-labelledby
  const styles = menuLateralStyles();

  // React → DOM: el <dialog> tiene su propio estado interno (atributo `open`)
  // que React no controla. Traducimos la prop `open` a llamadas imperativas.
  // Los `if` evitan showModal() doble (lanza error) y close() redundante.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal(); // focus trap + backdrop + Esc
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Click afuera: el click sobre el backdrop cae en el <dialog> mismo
  // (target === currentTarget). Un click dentro del panel no cierra.
  function handleOverlayClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.overlay}
      aria-labelledby={titleId}
      onClick={handleOverlayClick}
      // DOM → React: `close` se dispara siempre que el dialog se cierra (Esc,
      // dialog.close()...). Así el estado del padre nunca queda desfasado.
      onClose={onClose}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <Button variant="icon" className={styles.closeButton} onClick={onClose} aria-label="Cerrar menú">
            <XIcon size={20} weight="bold" />
          </Button>
        </header>

        <div className={styles.body}>
          {sections && sections.length > 0 && (
            <nav aria-label="Secciones">
              <ul className={styles.list}>
                {sections.map((section) => (
                  <li key={section.to}>
                    {/* NavLink navega sin recargar y marca el link activo.
                        onClick={onClose} cierra el drawer al navegar. */}
                    <NavLink to={section.to} className={styles.link} onClick={onClose}>
                      {section.icon}
                      <span>{section.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {children}
        </div>
      </div>
    </dialog>
  );
}