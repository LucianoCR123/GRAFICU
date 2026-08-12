import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { CATEGORIES } from "../constants";
import { COUNTRIES } from "../countries";
import { AUDIENCE_LISTS } from "../audience";
import AudienceCriterion from "../components/AudienceCriterion";

export default function CreatePoll() {
  const { user, setUser } = useAuth();
  const [category, setCategory] = useState("general");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [hasCounter, setHasCounter] = useState(false);
  const [counterQuestion, setCounterQuestion] = useState("");

  const [lists, setLists] = useState({});
  const [countries, setCountries] = useState([]);
  const [minAge, setMinAge] = useState("");
  const [maxAge, setMaxAge] = useState("");
  const [occupations, setOccupations] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);

  function toggleListValue(key, value) {
    setLists((prev) => {
      const current = prev[key] || [];
      return {
        ...prev,
        [key]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
      };
    });
  }

  function toggleCountry(code) {
    setCountries((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const cleanedOptions = options.map((o) => o.trim()).filter(Boolean);
    if (!question.trim()) return setError("Falta la pregunta");
    if (cleanedOptions.length < 2) return setError("Se necesitan al menos 2 opciones");

    const audience = {};
    for (const { key } of AUDIENCE_LISTS) {
      if (lists[key]?.length) audience[key] = lists[key];
    }
    if (countries.length) audience.countries = countries;
    if (minAge) audience.minAge = Number(minAge);
    if (maxAge) audience.maxAge = Number(maxAge);
    const occList = occupations
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean);
    if (occList.length) audience.occupations = occList;

    setSaving(true);
    try {
      const result = await api.createPoll({
        category,
        question: question.trim(),
        options: cleanedOptions,
        counterQuestion: hasCounter ? counterQuestion.trim() : "",
        audience,
      });
      setCreated(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (created) {
    return (
      <div className="page">
        <div className="card" style={{ textAlign: "center" }}>
          <h1>¡Enviada!</h1>
          <p className="muted">
            Tu encuesta quedó en revisión. Cuando la aprueben va a salir en el feed y tu código va a
            funcionar para compartirla.
          </p>
          <div className="share-code" style={{ margin: "1.4rem 0" }}>
            {created.shareCode}
          </div>
          <p className="muted small">Guarda este código: es el que le vas a pasar a tus amigos.</p>
          <Link to="/perfil">
            <button style={{ marginTop: "1rem" }}>Ver mis encuestas</button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>Crea tu encuesta</h1>
      <p className="muted small">
        La revisamos antes de publicarla en el feed. Puedes dirigirla a un público específico.
      </p>

      <form className="card form" onSubmit={handleSubmit}>
        <div className="field">
          <label>Categoría</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Tu pregunta</label>
          <textarea
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ej: ¿Cuál es el peor consejo que te han dado?"
          />
        </div>

        <div className="field">
          <label>Opciones</label>
          {options.map((opt, i) => (
            <div className="option-input-row" key={i} style={{ marginBottom: "0.5rem" }}>
              <input
                type="text"
                value={opt}
                onChange={(e) => setOptions((opts) => opts.map((o, idx) => (idx === i ? e.target.value : o)))}
              />
              {options.length > 2 && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setOptions((opts) => opts.filter((_, idx) => idx !== i))}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          {options.length < 8 && (
            <button type="button" className="secondary" onClick={() => setOptions((opts) => [...opts, ""])}>
              + Agregar opción
            </button>
          )}
        </div>

        <div className="checkbox-row">
          <input
            type="checkbox"
            id="hasCounter"
            checked={hasCounter}
            onChange={(e) => setHasCounter(e.target.checked)}
          />
          <label htmlFor="hasCounter">Agregar pregunta de control</label>
        </div>

        {hasCounter && (
          <div className="field">
            <label>Pregunta de control (usa las mismas opciones)</label>
            <textarea
              rows={2}
              value={counterQuestion}
              onChange={(e) => setCounterQuestion(e.target.value)}
              placeholder="Ej: ¿Qué le dirías a tus amigos que respondiste?"
            />
          </div>
        )}

        <h2>¿Para quién es?</h2>
        <p className="muted small" style={{ marginTop: "-0.4rem" }}>
          Si no eliges nada, es para todo el mundo. Quien no cumpla el perfil no la verá en su feed y no
          podrá votar.
        </p>

        {AUDIENCE_LISTS.map((criterion) => (
          <AudienceCriterion
            key={criterion.key}
            criterion={criterion}
            selected={lists[criterion.key]}
            onToggle={toggleListValue}
          />
        ))}

        <div className="field">
          <label>Edad</label>
          <div className="age-range">
            <input
              type="number"
              min={13}
              max={120}
              placeholder="Desde"
              value={minAge}
              onChange={(e) => setMinAge(e.target.value)}
            />
            <input
              type="number"
              min={13}
              max={120}
              placeholder="Hasta"
              value={maxAge}
              onChange={(e) => setMaxAge(e.target.value)}
            />
          </div>
        </div>

        {user.occupation ? (
          <div className="field">
            <label>Ocupaciones (separadas por coma)</label>
            <input
              type="text"
              placeholder="Ej: ingeniero, médico, estudiante"
              value={occupations}
              onChange={(e) => setOccupations(e.target.value)}
            />
          </div>
        ) : (
          <div className="field">
            <label>🔒 Ocupación</label>
            <div className="criterion-locked">
              <p className="muted small" style={{ marginTop: 0 }}>
                Para dirigir tu encuesta por ocupación, primero cuéntanos en qué trabajas tú.
              </p>
              <input
                type="text"
                placeholder="Ej: ingeniero"
                onBlur={async (e) => {
                  if (!e.target.value.trim()) return;
                  const updated = await api.updateProfile({ occupation: e.target.value.trim() });
                  setUser(updated);
                }}
              />
              <p className="privacy-note">
                🔒 Es completamente privado: nadie ve tu ocupación. Solo se usa de forma anónima y
                agrupada para los resultados.
              </p>
            </div>
          </div>
        )}

        <div className="field">
          <label>Países</label>
          <div className="audience-options audience-options-scroll">
            {COUNTRIES.map((c) => (
              <button
                key={c.code}
                type="button"
                className={`chip-toggle ${countries.includes(c.code) ? "chip-toggle-active" : ""}`}
                onClick={() => toggleCountry(c.code)}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={saving}>
          {saving ? "Enviando..." : "Enviar para revisión"}
        </button>
      </form>
    </div>
  );
}
