import { useId } from "react";
import type { ReactNode } from "react";
import { NavLink } from "react-router";

import { menuLateralStyles } from "./menu-lateral.styles";
import type { DrawerSection } from "./Drawer";

type MenúFijoLateralProps = {
  title?: string;
  sections?: DrawerSection[];
  children?: ReactNode;
};

export function MenúFijoLateral({
  title = "Menú",
  sections,
  children,
}: MenúFijoLateralProps) {
  const titleId = useId();
  const styles = menuLateralStyles();

  return (
    <aside className={styles.panel} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
      </header>

      <div className={styles.body}>
        {sections && sections.length > 0 && (
          <nav aria-label="Secciones">
            <ul className={styles.list}>
              {sections.map((section) => (
                <li key={section.to}>
                  <NavLink to={section.to} className={styles.link}>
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
    </aside>
  );
}
