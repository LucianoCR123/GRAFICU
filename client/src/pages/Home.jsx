import { Link, useSearchParams } from "react-router-dom";
import { useGuestPreview } from "../GuestPreview";
import SwipeFeed from "../components/SwipeFeed";

import AgeDiscovery from "./AgeDiscovery";

const modes = [
  { id: "reto", title: "¿Qué tan parecido pensamos?", detail: "Tres dilemas picantes. Reta a un amigo y comparen lo que eligieron.", mark: "♥" },
  { id: "edad", title: "Gente de tu edad", detail: "Descubre cómo votan quienes comparten tu rango de edad.", mark: "◎" },
  { id: "daily", title: "Graficu Daily", detail: "Tres preguntas para descubrir cómo respondió la comunidad.", mark: "◷" },
  { id: "explorar", title: "Explorar", detail: "Vota y compara por país, edad o género.", mark: "◎" },
  { id: "estudios", title: "Estudios", detail: "Pon tu respuesta frente a una encuesta real.", mark: "▥" },
  { id: "divididas", title: "Más divididas", detail: "Las preguntas con las respuestas más parejas.", mark: "◐" },
];

export default function Home() {
  const [params] = useSearchParams();
  const selected = modes.find(({ id }) => id === params.get("vista") && !["estudios", "reto"].includes(id));
  const preview = useGuestPreview();
  const homePath = preview ? "/?prueba=1" : "/";

  if (selected) {
    return (
      <div className="home-view mode-view">
        <header className="mode-header">
          <Link to={homePath}>← Inicio</Link>
          <h1>{selected.title}</h1>
        </header>
        {selected.id === "edad" ? <AgeDiscovery /> : <SwipeFeed key={selected.id} mode={selected.id} />}
      </div>
    );
  }

  return (
    <main className="page mode-hub">
      <div aria-label="Graficu" className="graficu-wordmark"><span aria-hidden="true">▥</span> graficu</div>
      <h1>¿Tú qué piensas?</h1>
      {preview && <p className="muted small">Modo invitado · Tus votos quedan en este navegador.</p>}
      <p className="hub-intro">Responde una pregunta y descubre cómo la ven los demás.</p>

      <nav className="mode-grid" aria-label="Modalidades de Graficu">
        {modes.map(({ id, title, detail, mark }) => {
          const path = id === "reto" ? "/reto" : id === "estudios"
            ? preview ? "/estudios?prueba=1" : "/estudios"
            : `/?vista=${id}${preview ? "&prueba=1" : ""}`;
          return (
            <Link key={id} to={path} className={`mode-card mode-card-${id}`}>
              <span className="mode-mark" aria-hidden="true">{mark}</span>
              <span className="mode-title">{title}</span>
              <span className="mode-detail">{detail}</span>
              {id === "daily" && <span className="daily-art" aria-hidden="true"><i /><i /><i /></span>}
            </Link>
          );
        })}
      </nav>
    </main>
  );
}
