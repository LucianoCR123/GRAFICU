import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { readGuestVote, saveGuestVote, useGuestPreview } from "../GuestPreview";
import { useAuth } from "../AuthContext";
import { labelFor, CATEGORIES, CATEGORY_EMOJI, PROFILE_FIELD_PHRASES } from "../constants";
import { describeAudience, hasAudience } from "../audience";
import { studyForPoll } from "../studies";
import StudyResults from "./StudyResults";
import ResultsChart from "./ResultsChart";
import MajorityGuess, { MajorityGuessResult } from "./MajorityGuess";

export default function FeedCard({ poll, onRevealed }) {
  const { user } = useAuth();
  const study = studyForPoll(poll.id);
  const preview = useGuestPreview();
  const [myVote, setMyVote] = useState(() => preview ? readGuestVote(poll.id) : poll.myVote);
  const [voting, setVoting] = useState(false);
  const [voteError, setVoteError] = useState("");
  const [guess, setGuess] = useState(null);
  const [awaitingGuess, setAwaitingGuess] = useState(false);
  const [results, setResults] = useState(null);
  const [resultsError, setResultsError] = useState("");
  const [resultsAttempt, setResultsAttempt] = useState(0);

  const hasVoted = Boolean(myVote);
  const guestRestricted = preview && (poll.requiredProfileField || hasAudience(poll.audience));
  const missingField = !preview && poll.requiredProfileField && user && !user[poll.requiredProfileField];
  const blockedByAudience = !preview && user && poll.canVote && !poll.canVote.ok;
  const canVoteInline = (user || preview) && !guestRestricted && !poll.hasCounterQuestion && !missingField && !blockedByAudience;
  useEffect(() => {
    if (!hasVoted || awaitingGuess) return;
    let active = true;
    api.getResults(poll.id).then(
      (data) => { if (active) setResults(data); },
      (err) => { if (active) setResultsError(err.message); },
    );
    return () => { active = false; };
  }, [hasVoted, awaitingGuess, poll.id, resultsAttempt]);

  async function handleVote(optionId) {
    setVoteError("");
    setVoting(true);
    try {
      const vote = preview ? saveGuestVote(poll.id, { optionId }) : await api.vote(poll.id, { optionId });
      setAwaitingGuess(Boolean(study) || poll.totalVotes > 0);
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
        {study && <span className="badge">Tu voto vs. el estudio</span>}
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

      <h2 className="feed-card-question">{poll.question}</h2>

      {!hasVoted && !canVoteInline && (
        <ul className="poll-option-preview">
          {poll.options.map((option) => <li key={option.id}>{option.label}</li>)}
        </ul>
      )}

      {!hasVoted && !user && !preview && (
        <div className="vote-locked-banner">
          <p className="muted small">Inicia sesión para votar.</p>
          <Link to="/login">
            <button type="button">Entrar</button>
          </Link>
        </div>
      )}

      {guestRestricted && (
        <p className="muted small">Encuesta con requisitos de participación. <Link to={`/encuestas/${poll.id}`}>Ver resultados</Link></p>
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
            >
              {o.label}
            </button>
          ))}
        </div>
      )}

      {!hasVoted && (user || preview) && !guestRestricted && !missingField && !blockedByAudience && poll.hasCounterQuestion && (
        <Link to={`/encuestas/${poll.id}`}>
          <button type="button">Responder (tiene pregunta de control)</button>
        </Link>
      )}

      {voteError && <p className="error">{voteError}</p>}

      {hasVoted && (
        <div>
          {preview && <p className="muted small">Voto de prueba. Los resultados muestran los votos de la comunidad.</p>}
          <p className="success">Tu voto: {poll.options.find((option) => option.id === myVote.optionId)?.label}</p>
          {awaitingGuess ? (
            <MajorityGuess options={poll.options}
              question={study ? `¿Qué opción crees que quedó primera en la encuesta de ${study.source}?` : undefined}
              onReveal={(prediction) => {
              setGuess(prediction);
              setAwaitingGuess(false);
            }} />
          ) : results && study ? (
            <StudyResults study={study} community={results.overall} guess={guess} />
          ) : results ? (
            <>
              {guess && <MajorityGuessResult
                options={poll.options}
                bucket={results.overall}
                guess={guess}
                myOptionId={preview ? undefined : myVote.optionId}
              />}
              <ResultsChart
                compact
                data={poll.options.map((option) => ({
                  id: option.id,
                  label: option.label,
                  percent: results.overall.percent[option.id] ?? 0,
                }))}
                totalVotes={results.overall.totalVotes}
              />
            </>
          ) : resultsError ? (
            <div>
              <p className="error">{resultsError}</p>
              <button type="button" className="secondary" onClick={() => {
                setResultsError("");
                setResultsAttempt((attempt) => attempt + 1);
              }}>
                Reintentar
              </button>
            </div>
          ) : (
            <p className="muted small" role="status">Cargando resultados...</p>
          )}
          {!awaitingGuess && <div className="feed-card-footer">
            {results && <span className="muted small">{results.overall.totalVotes} votos</span>}
            <Link to={`/encuestas/${poll.id}`} className="small">Comparar resultados →</Link>
          </div>}
          {onRevealed && results && (
            <button type="button" onClick={onRevealed}>Continuar</button>
          )}
        </div>
      )}
    </div>
  );
}
