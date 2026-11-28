import { useState } from "react";
import { Link } from "react-router-dom";
import { hasAudience } from "../audience";
import FeedCard from "./FeedCard";

function getDailyPolls(polls, utcDay) {
  const eligible = polls
    .filter((poll) => (
      !poll.case && !poll.hasCounterQuestion && !poll.requiredProfileField
      && !hasAudience(poll.audience) && poll.category !== "sexuality"
    ))
    .sort((a, b) => a.id.localeCompare(b.id));
  const count = Math.min(3, eligible.length);
  return Array.from({ length: count }, (_, index) =>
    eligible[(utcDay + index) % eligible.length]
  );
}

export default function DailyRound({ polls }) {
  const [dailyPolls] = useState(() => getDailyPolls(polls, Math.floor(Date.now() / 86_400_000)));
  const [round, setRound] = useState(0);

  if (!dailyPolls.length) {
    return <p className="page muted">Por ahora no hay preguntas para el Daily.</p>;
  }

  if (round === dailyPolls.length) {
    return (
      <div className="page daily-finish">
        <h1>Completaste Graficu Daily</h1>
        <p>Viste cómo respondió la comunidad en {round === 1 ? "una pregunta" : `${round} preguntas`}.</p>
        <Link to="/?vista=explorar">Explorar otras encuestas →</Link>
      </div>
    );
  }

  const poll = dailyPolls[round];
  return (
    <div className="daily-round">
      <header className="daily-progress">
        <span>Pregunta {round + 1} de {dailyPolls.length}</span>
        <progress value={round + 1} max={dailyPolls.length} aria-label="Progreso de la ronda" />
      </header>
      <FeedCard key={poll.id} poll={poll} onRevealed={() => setRound(round + 1)} />
    </div>
  );
}
