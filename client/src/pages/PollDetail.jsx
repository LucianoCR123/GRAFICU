import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { labelFor, CATEGORIES, PROFILE_FIELD_PHRASES } from "../constants";
import { describeAudience, hasAudience } from "../audience";
import DemographicFilters from "../components/DemographicFilters";
import ResultsChart from "../components/ResultsChart";
import CommentSection from "../components/CommentSection";

export default function PollDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [poll, setPoll] = useState(null);
  const [error, setError] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [selectedCounter, setSelectedCounter] = useState("");
  const [voting, setVoting] = useState(false);
  const [voteError, setVoteError] = useState("");

  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState(null);
  const [resultsError, setResultsError] = useState("");
  const [filters, setFilters] = useState({ country: "", gender: "", ageBracket: "" });

  useEffect(() => {
    setPoll(null);
    setResults(null);
    setShowResults(false);
    api
      .getPoll(id)
      .then((p) => {
        setPoll(p);
        if (p.myVote) setShowResults(true);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => {
    if (!showResults) return;
    setResults(null);
    api
      .getResults(id, filters)
      .then(setResults)
      .catch((err) => setResultsError(err.message));
  }, [id, showResults, filters]);

  async function handleVote(e) {
    e.preventDefault();
    setVoteError("");
    if (!selectedOption) {
      setVoteError("Elige una opción");
      return;
    }
    if (poll.counterQuestion && !selectedCounter) {
      setVoteError("Responde también la pregunta de control");
      return;
    }
    setVoting(true);
    try {
      const vote = await api.vote(id, { optionId: selectedOption, counterOptionId: selectedCounter || undefined });
      setPoll((p) => ({ ...p, myVote: vote }));
      setShowResults(true);
    } catch (err) {
      setVoteError(err.message);
    } finally {
      setVoting(false);
    }
  }

  if (error) return <div className="page error">{error}</div>;
  if (!poll) return <div className="page muted">Cargando...</div>;

  const alreadyVoted = Boolean(poll.myVote);
  const missingField = poll.requiredProfileField && user && !user[poll.requiredProfileField];
  const blockedByAudience = user && poll.canVote && !poll.canVote.ok;

  return (
    <div className="page">
      <p>
        <Link to="/" className="muted small">
          ← Volver a encuestas
        </Link>
      </p>
      <span className="badge">{labelFor(CATEGORIES, poll.category)}</span>
      {hasAudience(poll.audience) && (
        <span className="badge badge-audience" style={{ marginLeft: "0.4rem" }}>
          {describeAudience(poll.audience)}
        </span>
      )}
      {poll.status === "pending" && (
        <span className="badge badge-counter" style={{ marginLeft: "0.4rem" }}>
          Pendiente de aprobación
        </span>
      )}

      {poll.case && (
        <div className="case-block" style={{ marginTop: "0.8rem" }}>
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

      <h1>{poll.question}</h1>

      {!alreadyVoted && blockedByAudience && (
        <div className="card vote-locked-banner">
          <p className="muted small">
            No puedes votar en esta encuesta: {describeAudience(poll.audience).toLowerCase()}. Puedes ver
            los resultados abajo.
          </p>
        </div>
      )}

      {!alreadyVoted && !blockedByAudience && missingField && (
        <div className="card vote-locked-banner-full">
          <p>
            🔒 Tienes que participar para ver los resultados. Para participar en esta encuesta
            necesitamos que agregues {PROFILE_FIELD_PHRASES[poll.requiredProfileField]} a tu perfil.
          </p>
          <p className="muted small">
            Recuerda que todo es anónimo: nadie ve tu información y no la vendemos ni la compartimos con
            nadie. Solo se usa de forma agrupada para mostrar estos resultados.
          </p>
          <Link to="/perfil">
            <button type="button">Completar mi perfil</button>
          </Link>
        </div>
      )}

      {!alreadyVoted && !missingField && !blockedByAudience && (
        <form className="card" onSubmit={handleVote}>
          <div className="option-list">
            {poll.options.map((o) => (
              <label
                key={o.id}
                className={`option-row ${selectedOption === o.id ? "option-row-selected" : ""}`}
              >
                <input
                  type="radio"
                  name="option"
                  value={o.id}
                  checked={selectedOption === o.id}
                  onChange={() => setSelectedOption(o.id)}
                />
                {o.label}
              </label>
            ))}
          </div>

          {poll.counterQuestion && (
            <div className="counter-question-box">
              <h2>{poll.counterQuestion}</h2>
              <div className="option-list">
                {poll.options.map((o) => (
                  <label
                    key={o.id}
                    className={`option-row ${selectedCounter === o.id ? "option-row-selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name="counter"
                      value={o.id}
                      checked={selectedCounter === o.id}
                      onChange={() => setSelectedCounter(o.id)}
                    />
                    {o.label}
                  </label>
                ))}
              </div>
            </div>
          )}

          {voteError && <p className="error">{voteError}</p>}

          {user ? (
            <button type="submit" disabled={voting}>
              {voting ? "Votando..." : "Votar"}
            </button>
          ) : (
            <div className="vote-locked-banner">
              <p className="muted small">Necesitas una cuenta para votar.</p>
              <Link to="/registro">
                <button type="button">Crear cuenta</button>
              </Link>
            </div>
          )}
        </form>
      )}

      {alreadyVoted && <p className="success">Ya votaste en esta encuesta.</p>}

      {(alreadyVoted || !missingField) && !showResults && (
        <button className="secondary" onClick={() => setShowResults(true)} style={{ marginTop: "1rem" }}>
          Ver resultados
        </button>
      )}

      {(alreadyVoted || !missingField) && showResults && (
        <div style={{ marginTop: "1.6rem" }}>
          <div className="results-header">
            <h2 style={{ margin: 0 }}>Resultados</h2>
            {results && <span className="muted small">{results.totalVotes} votos totales</span>}
          </div>

          <DemographicFilters filters={filters} onChange={setFilters} />

          {resultsError && <p className="error">{resultsError}</p>}
          {!results && !resultsError && <p className="muted">Cargando resultados...</p>}

          {results && (
            <>
              <ResultsChart
                data={poll.options.map((o) => ({
                  id: o.id,
                  label: o.label,
                  percent: (results.filtered ?? results.overall).percent[o.id] ?? 0,
                }))}
                totalVotes={(results.filtered ?? results.overall).totalVotes}
              />

              {results.crosstab && (
                <div className="crosstab-stat">
                  <span className="big-number">{results.crosstab.consistencyRate}%</span>
                  <p className="muted small" style={{ margin: 0 }}>
                    de quienes respondieron ambas preguntas dieron la misma respuesta a la pregunta de
                    control ({results.crosstab.totalAnsweredBoth} personas)
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {poll.shareCode && (
        <div className="share-block">
          <div>
            <div className="muted small">Compártela con tus amigos con este código</div>
            <div className="share-code">{poll.shareCode}</div>
          </div>
          <button
            className="secondary"
            onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/encuestas/${poll.id}`)}
          >
            Copiar link
          </button>
        </div>
      )}

      <CommentSection pollId={id} canComment={alreadyVoted} />
    </div>
  );
}
