import { useEffect, useState } from "react";
import FeedCard from "./FeedCard";
import DailyRound from "./DailyRound";
import { api } from "../api";

function closestPolls(polls) {
  return polls
    .filter((poll) => poll.totalVotes >= 10 && poll.options.length > 1)
    .map((poll) => {
      const percentages = poll.options.map(({ percent }) => percent);
      if (!percentages.every(Number.isFinite)) return null;
      const [first, second] = percentages.sort((a, b) => b - a);
      return { poll, gap: first - second };
    })
    .filter(Boolean)
    .sort((a, b) => a.gap - b.gap || b.poll.totalVotes - a.poll.totalVotes || a.poll.id.localeCompare(b.poll.id))
    .slice(0, 12)
    .map(({ poll }) => poll);
}

export default function SwipeFeed({ mode }) {
  const [polls, setPolls] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setPolls(null);
    api
      .listPolls({ sort: mode === "trending" ? "trending" : undefined })
      .then((data) => setPolls(mode === "divididas" ? closestPolls(data) : data))
      .catch((err) => setError(err.message));
  }, [mode]);

  if (mode === "daily" && polls) return <DailyRound polls={polls} />;

  return (
    <div className="swipe-feed-scroll">
      {error && (
        <div className="feed-card">
          <p className="error">{error}</p>
        </div>
      )}

      {!polls && !error && (
        <div className="feed-card">
          <p className="muted">Cargando...</p>
        </div>
      )}

      {polls && polls.length === 0 && (
        <div className="feed-card">
          <div className="empty-state">{mode === "divididas" ? "Aún no hay encuestas con al menos 10 votos." : "Todavía no hay encuestas."}</div>
        </div>
      )}

      {polls?.map((poll) => (
        <FeedCard key={poll.id} poll={poll} />
      ))}
    </div>
  );
}
