import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { readGuestVote, saveGuestVote, useGuestPreview } from "../GuestPreview";
import { useAuth } from "../AuthContext";
import { labelFor, CATEGORIES, PROFILE_FIELD_PHRASES } from "../constants";
import { describeAudience, hasAudience } from "../audience";
import DemographicFilters, { describeFilters } from "../components/DemographicFilters";
import ResultsChart from "../components/ResultsChart";
import MajorityGuess, { MajorityGuessResult } from "../components/MajorityGuess";
import StudyResults from "../components/StudyResults";
import { studyForPoll } from "../studies";
import CommentSection from "../components/CommentSection";

export default function PollDetail() {
  const { id } = useParams();
  return <PollDetailContent key={id} id={id} />;
}

function PollDetailContent({ id }) {
  const { user } = useAuth();
  const study = studyForPoll(id);
  const preview = useGuestPreview();

  const [poll, setPoll] = useState(null);
  const [error, setError] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [selectedCounter, setSelectedCounter] = useState("");
  const [voting, setVoting] = useState(false);
  const [voteError, setVoteError] = useState("");

  const [guess, setGuess] = useState(null);
  const [awaitingGuess, setAwaitingGuess] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState(null);
  const [resultsError, setResultsError] = useState("");
  const [filters, setFilters] = useState({ country: "", gender: "", ageBracket: "" });

  useEffect(() => {
    let active = true;
    api.getPoll(id).then(
      (data) => {
        if (!active) return;
        const myVote = preview ? readGuestVote(id) : data.myVote;
        setPoll({ ...data, myVote });
        setShowResults(Boolean(myVote) || (preview && Boolean(data.requiredProfileField || hasAudience(data.audience))));
      },
      (err) => { if (active) setError(err.message); },
    );
    return () => { active = false; };
  }, [id, preview]);

  useEffect(() => {
    if (!showResults) return;
    let active = true;
    setResults(null);
    setResultsError("");
    api.getResults(id, filters).then(
      (data) => { if (active) setResults(data); },
      (err) => { if (active) setResultsError(err.message); },
    );
    return () => { active = false; };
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
      const payload = { optionId: selectedOption, counterOptionId: selectedCounter || undefined };
      const vote = preview ? saveGuestVote(id, payload) : await api.vote(id, payload);
      setPoll((p) => ({ ...p, myVote: vote }));
      const canGuess = Boolean(study) || poll.totalVotes > 0;
      setAwaitingGuess(canGuess);
      setShowResults(!canGuess);
    } catch (err) {
      setVoteError(err.message);
    } finally {
      setVoting(false);
    }
  }

  if (error) return <div className="page error">{error}</div>;
  if (!poll) return <div className="page muted">Cargando...</div>;

  const alreadyVoted = Boolean(poll.myVote);
  const resultGroups = results
    ? [
        { label: "Global", bucket: results.overall },
        ...(results.filtered ? [{ label: describeFilters(filters), bucket: results.filtered }] : []),
      ]
    : [];
  const guestRestricted = preview && (poll.requiredProfileField || hasAudience(poll.audience));
  const missingField = !preview && poll.requiredProfileField && user && !user[poll.requiredProfileField];
  const blockedByAudience = !preview && user && poll.canVote && !poll.canVote.ok;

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

      {preview && <p className="muted small">
        {guestRestricted ? "Esta pregunta tiene requisitos de participación. Puedes ver los resultados." : "Modo invitado. Tu voto se queda en este navegador."}
      </p>}

      {!alreadyVoted && !guestRestricted && !missingField && !blockedByAudience && (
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

          {user || preview ? (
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

      {alreadyVoted && <p className="success">
        Tu voto: {poll.options.find((option) => option.id === poll.myVote.optionId)?.label}
      </p>}

      {awaitingGuess && (
        <MajorityGuess options={poll.options}
          question={study ? `¿Qué opción crees que quedó primera en la encuesta de ${study.source}?` : undefined}
          onReveal={(prediction) => {
          setGuess(prediction);
          setAwaitingGuess(false);
          setShowResults(true);
        }} />
      )}

      {!alreadyVoted && blockedByAudience && !missingField && !showResults && (
        <button className="secondary" onClick={() => setShowResults(true)} style={{ marginTop: "1rem" }}>
          Ver resultados
        </button>
      )}

      {(alreadyVoted || !missingField) && showResults && (
        <div style={{ marginTop: "1.6rem" }}>
          <div className="results-header">
            <h2 style={{ margin: 0 }}>Resultados</h2>
          </div>

          <DemographicFilters filters={filters} onChange={setFilters} />

          {resultsError && <p className="error">{resultsError}</p>}
          {!results && !resultsError && <p className="muted">Cargando resultados...</p>}

          {results && (
            <>
              {guess && !study && <MajorityGuessResult
                options={poll.options}
                bucket={results.overall}
                guess={guess}
                myOptionId={preview ? undefined : poll.myVote.optionId}
              />}
              {study && <StudyResults study={study} community={results.overall} guess={guess} />}
              {(!study || results.filtered) && <div className={results.filtered ? "result-groups result-groups-compared" : "result-groups"}>
                {resultGroups.map(({ label, bucket }) => (
                  <section key={label} className="result-group" aria-label={label}>
                    <h3>{label} · {bucket.totalVotes} {bucket.totalVotes === 1 ? "voto" : "votos"}</h3>
                    <ResultsChart
                      compact={Boolean(results.filtered)}
                      data={poll.options.map((option) => ({
                        id: option.id,
                        label: option.label,
                        percent: bucket.percent[option.id] ?? 0,
                      }))}
                      totalVotes={bucket.totalVotes}
                    />
                  </section>
                ))}
              </div>}

              {results.crosstab && !results.filtered && (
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

      <CommentSection pollId={id} canComment={!preview && alreadyVoted} readOnly={preview} />
    </div>
  );
}
