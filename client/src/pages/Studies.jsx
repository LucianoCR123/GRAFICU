import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useGuestPreview } from "../GuestPreview";
import { useAuth } from "../AuthContext";
import MajorityGuess from "../components/MajorityGuess";
import StudyResults from "../components/StudyResults";
import { studies } from "../studies";

const storageKey = (id) => `graficu:study-preview:${id}`;

function getLocalVote(study) {
  try {
    const vote = localStorage.getItem(storageKey(study.id));
    return study.options.some(({ id }) => id === vote) ? vote : null;
  } catch {
    return null;
  }
}

function StudyRound({ study, preview, onContinue, isLast }) {
  const { user } = useAuth();
  const [vote, setVote] = useState(() => preview ? getLocalVote(study) : null);
  const [ready, setReady] = useState(preview);
  const [guess, setGuess] = useState(null);
  const [revealed, setRevealed] = useState(Boolean(vote));
  const [community, setCommunity] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (preview) return;
    let active = true;
    setError("");
    api.getPoll(study.id).then((poll) => {
      if (!active) return;
      const optionId = poll.myVote?.optionId ?? null;
      setVote(optionId);
      setRevealed(Boolean(optionId));
      setReady(true);
    }).catch((err) => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [preview, study.id, attempt, user]);

  useEffect(() => {
    if (preview || !revealed) return;
    let active = true;
    api.getResults(study.id).then((data) => {
      if (active) setCommunity(data.overall);
    }).catch((err) => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [preview, study.id, revealed]);

  async function submitVote(optionId) {
    setSaving(true);
    setError("");
    try {
      if (preview) {
        try {
          localStorage.setItem(storageKey(study.id), optionId);
        } catch {
          // The current round still works when browser storage is unavailable.
        }
        setVote(optionId);
      } else {
        const saved = await api.vote(study.id, { optionId });
        setVote(saved.optionId);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="study-round">
      <h1>{study.question}</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {!ready && !error && <p role="status">Cargando pregunta…</p>}
      {!ready && error && (
        <p><button type="button" className="secondary" onClick={() => setAttempt((value) => value + 1)}>Reintentar</button>
          {" "}<Link to="/estudios?prueba=1">Abrir modo de prueba</Link></p>
      )}
      {ready && !vote && (
        preview || user ? (
          <div className="option-list">
            {study.options.map((option) => (
              <button key={option.id} type="button" className="secondary" disabled={saving}
                onClick={() => submitVote(option.id)}>
                {option.label}
              </button>
            ))}
          </div>
        ) : <p><Link to="/login" state={{ from: "/estudios" }}>Inicia sesión para votar</Link>.</p>
      )}
      {vote && !revealed && (
        <MajorityGuess options={study.options} question={`¿Qué opción crees que quedó primera en la encuesta de ${study.source}?`}
          onReveal={(prediction) => { setGuess(prediction); setRevealed(true); }} />
      )}
      {revealed && (
        <>
          <StudyResults study={study} myOptionId={vote} guess={guess} preview={preview}
            community={preview ? { totalVotes: 1, counts: { [vote]: 1 } } : community} />
          <button type="button" onClick={onContinue}>{isLast ? "Terminar ronda" : "Siguiente pregunta"}</button>
        </>
      )}
    </section>
  );
}

export default function Studies() {
  const preview = useGuestPreview();
  return <StudiesRound key={String(preview)} preview={preview} />;
}

function StudiesRound({ preview }) {
  const [index, setIndex] = useState(0);
  const study = studies[index];
  return (
    <main className="page studies-page">
      <header className="studies-header">
        <Link to={preview ? "/?prueba=1" : "/"}>← Inicio</Link>
        <span className="badge">Tu voto vs. el estudio</span>
      </header>
      {preview && <p className="muted small">Modo de prueba. Tus respuestas se guardan en este navegador.</p>}
      {study ? (
        <>
          <div className="study-progress">
            <span>Pregunta {index + 1} de {studies.length}</span>
            <progress value={index + 1} max={studies.length} aria-label="Progreso de la ronda" />
          </div>
          <StudyRound key={study.id} study={study} preview={preview}
            onContinue={() => setIndex((value) => value + 1)} isLast={index + 1 === studies.length} />
        </>
      ) : (
        <section className="study-round">
          <h1>Comparaste {studies.length} encuestas</h1>
          <p>¿Cuál resultado te sorprendió más?</p>
          <ul className="study-review">
            {studies.map((item, position) => (
              <li key={item.id}>
                <button type="button" className="link" onClick={() => setIndex(position)}>{item.question}</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
