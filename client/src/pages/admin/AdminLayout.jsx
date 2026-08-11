import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import { api } from "../../api";

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [pendingCount, setPendingCount] = useState(0);

  // Se recuenta al cambiar de pantalla para que el contador baje apenas
  // apruebes o rechaces algo.
  useEffect(() => {
    api
      .adminPendingPolls()
      .then((polls) => setPendingCount(polls.length))
      .catch(() => {});
  }, [location.pathname]);

  return (
    <div className="admin-shell">
      <div className="admin-topbar">
        <Link to="/admin" className="brand-mark">
          GRAFICU Admin
        </Link>
        <div className="admin-topbar-links">
          <NavLink to="/admin" end className={({ isActive }) => (isActive ? "active" : "")}>
            Encuestas
          </NavLink>
          <NavLink to="/admin/pendientes" className={({ isActive }) => (isActive ? "active" : "")}>
            Pendientes{pendingCount > 0 ? ` (${pendingCount})` : ""}
          </NavLink>
          <NavLink to="/admin/casos" className={({ isActive }) => (isActive ? "active" : "")}>
            Casos
          </NavLink>
          <Link to="/">Ver la app</Link>
          <span className="muted small">{user?.email}</span>
          <button className="secondary" onClick={logout}>
            Salir
          </button>
        </div>
      </div>
      <div className="admin-container">
        <Outlet />
      </div>
    </div>
  );
}
