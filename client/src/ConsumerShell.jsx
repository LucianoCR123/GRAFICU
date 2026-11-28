import { Routes, Route, Navigate } from "react-router-dom";
import { GuestPreviewProvider } from "./GuestPreview";
import BottomNav from "./components/BottomNav";
import { RequireAuth } from "./components/RouteGuards";
import FriendChallenge from "./pages/FriendChallenge";
import Home from "./pages/Home";
import Studies from "./pages/Studies";
import Categories from "./pages/Categories";
import CreatePoll from "./pages/CreatePoll";
import Trending from "./pages/Trending";
import PollDetail from "./pages/PollDetail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";

// Shell tipo app movil: frame del ancho de un telefono + bottom nav fijo.
// Todo lo de /admin vive FUERA de este shell (ver App.jsx) porque es una
// herramienta de escritorio para Luciano, no parte de la experiencia movil.
export default function ConsumerShell() {
  return (
    <GuestPreviewProvider>
      <div className="app-frame">
      <div className="app-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/reto" element={<FriendChallenge />} />
          <Route path="/estudios" element={<Studies />} />
          <Route path="/categorias" element={<Categories />} />
          <Route
            path="/crear"
            element={
              <RequireAuth>
                <CreatePoll />
              </RequireAuth>
            }
          />
          <Route path="/tendencias" element={<Trending />} />
          <Route path="/encuestas/:id" element={<PollDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Register />} />
          <Route
            path="/perfil"
            element={
              <RequireAuth>
                <Profile />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <BottomNav />
      </div>
    </GuestPreviewProvider>
  );
}
