import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { labelFor, CATEGORIES, CATEGORY_EMOJI, PROFILE_FIELD_PHRASES } from "../constants";
import { describeAudience, hasAudience } from "../audience";
import ResultsChart from "./ResultsChart";

export default function FeedCard({ poll }) {
  const { user } = useAuth();
  const [myVote, setMyVote] = useState(poll.myVote);
  const [voting, setVoting] = useState(false);
  const [voteError, setVoteError] = useState("");
  const [results, setResults] = useState(null);

  const hasVoted = Boolean(myVote);
  const missingField = poll.requiredProfileField && user && !user[poll.requiredProfileField];
  const blockedByAudience = user && poll.canVote && !poll.canVote.ok;
  const canVoteInline = user && !poll.hasCounterQuestion && !missingField && !blockedByAudience;
  // Si falta completar un campo requerido, el resultado tambien queda
  // escondido como incentivo (ver resultados = participar). Para "no
  // logueado" y "bloqueado por audiencia" si se deja ver, es la curiosidad
  // que invita a crear cuenta o a enterarse de para quien es.
  const showBlurPreview = !hasVoted && !missingField && poll.totalVotes > 0;

  useEffect(() => {
    if (!hasVoted) return;
    api
      .getResults(poll.id)
      .then(setResults)
      .catch(() => {});
  }, [hasVoted, poll.id]);

  async function handleVote(optionId) {
    setVoteError("");
    setVoting(true);
    try {
      const vote = await api.vote(poll.id, { optionId });
      setMyVote(vote);
    } catch (err) {
      setVoteError(err.message);
    } finally {
      setVoting(false);
    }
  }

  return (
    <div className="feed-card">
      <div className="feed-card-emoji-bg" aria-hidden="true">
        {CATEGORY_EMOJI[poll.category]}
      </div>

      <div className="feed-card-badges">
        <span className="badge">{labelFor(CATEGORIES, poll.category)}</span>
        {poll.hasCounterQuestion && <span className="badge badge-counter">Pregunta de control</span>}
        {poll.case && <span className="badge badge-case">Caso</span>}
        {hasAudience(poll.audience) && (
          <span className="badge badge-audience">{describeAudience(poll.audience)}</span>
        )}
      </div>

      {poll.case && (
        <div className="case-block">
          <div className="case-block-title">{poll.case.title}</div>
          <div className="case-block-body">{poll.case.body}</div>
          {poll.case.sourceLinks?.length > 0 && (
            <div className="case-block-links">
              {poll.case.sourceLinks.map((link, i) => (
                <a key={i} href={link.url} target="_blank" rel="noreferrer">
                  🔗 {link.label}
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="feed-card-question">{poll.question}</div>

      {showBlurPreview && (
        <div className="feed-card-blur-preview">
          <span className="feed-card-blur-label">👀 Así va la gente</span>
          <div className="feed-card-blur-preview-chart">
            <ResultsChart
              compact
              data={poll.options.map((o) => ({ id: o.id, label: o.label, percent: o.percent ?? 0 }))}
              totalVotes={poll.totalVotes}
            />
          </div>
        </div>
      )}

      {!hasVoted && !user && (
        <div className="vote-locked-banner">
          <p className="muted small">Inicia sesión para votar.</p>
          <Link to="/login">
            <button type="button">Entrar</button>
          </Link>
        </div>
      )}

      {!hasVoted && blockedByAudience && (
        <div className="vote-locked-banner">
          <p className="muted small">
            No puedes votar en esta: {describeAudience(poll.audience).toLowerCase()}.
          </p>
        </div>
      )}

      {!hasVoted && user && !blockedByAudience && missingField && (
        <div className="vote-locked-banner-full">
          <p className="small">
            🔒 Vota para ver los resultados. Necesitamos {PROFILE_FIELD_PHRASES[poll.requiredProfileField]}{" "}
            en tu perfil para participar — es anónimo, nunca vendemos tu información.
          </p>
          <Link to="/perfil">
            <button type="button">Ir a perfil</button>
          </Link>
        </div>
      )}

      {!hasVoted && canVoteInline && (
        <div className="option-list">
          {poll.options.map((o) => (
            <button
              key={o.id}
              type="button"
              className="option-row"
              disabled={voting}
              onClick={() => handleVote(o.id)}
              style={{ textAlign: "left", background: "var(--surface)", color: "var(--text)" }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}

      {!hasVoted && user && !missingField && !blockedByAudience && poll.hasCounterQuestion && (
        <Link to={`/encuestas/${poll.id}`}>
          <button type="button">Responder (tiene pregunta de control)</button>
        </Link>
      )}

      {voteError && <p className="error">{voteError}</p>}

      {hasVoted && (
        <div>
          <ResultsChart
            compact
            data={poll.options.map((o) => ({
              id: o.id,
              label: o.label,
              percent: results?.overall.percent[o.id] ?? 0,
            }))}
            totalVotes={results?.totalVotes ?? poll.totalVotes}
          />
          <div className="feed-card-footer">
            <span className="muted small">{results?.totalVotes ?? poll.totalVotes} votos</span>
            <Link to={`/encuestas/${poll.id}`} className="small">
              Ver detalle completo →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
