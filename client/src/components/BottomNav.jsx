import { NavLink } from "react-router-dom";

import { House, Compass, SquarePlus, Flame, CircleUserRound } from "lucide-react";

const TABS = [
  { to: "/", Icon: House, label: "Inicio", end: true },
  { to: "/categorias", Icon: Compass, label: "Categorías" },
  { to: "/crear", Icon: SquarePlus, label: "Crear" },
  { to: "/tendencias", Icon: Flame, label: "Tendencias" },
  { to: "/perfil", Icon: CircleUserRound, label: "Perfil" },
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) => `bottom-nav-item ${isActive ? "active" : ""}`}
        >
          <tab.Icon size={21} strokeWidth={1.8} aria-hidden="true" />
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
