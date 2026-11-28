import { Link, Navigate } from "react-router-dom";
import { useGuestPreview } from "../GuestPreview";
import { useAuth } from "../AuthContext";

export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const preview = useGuestPreview();
  if (preview) return (
    <div className="page">
      <h1>Modo invitado</h1>
      <p>En esta vista puedes votar y ver resultados. Crear encuestas públicas y gestionar un perfil requieren una cuenta.</p>
      <Link to="/">Volver a Inicio</Link>
    </div>
  );
  if (loading) return null;
  return user ? children : <Navigate to="/login" replace />;
}

export function RequireAdmin({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user?.isAdmin ? children : <Navigate to="/" replace />;
}
