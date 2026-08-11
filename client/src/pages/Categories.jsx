import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { CATEGORIES, CATEGORY_EMOJI } from "../constants";
import PollListItem from "../components/PollListItem";

export default function Categories() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");

  const active = Boolean(search.trim() || category);

  useEffect(() => {
    if (!active) {
      setResults(null);
      return;
    }
    const timeout = setTimeout(() => {
      api
        .listPolls({ category, search: search.trim() })
        .then(setResults)
        .catch((err) => setError(err.message));
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, category, active]);

  async function handleCode(e) {
    e.preventDefault();
    setCodeError("");
    try {
      const { id } = await api.resolveCode(code.trim());
      navigate(`/encuestas/${id}`);
    } catch (err) {
      setCodeError(err.message);
    }
  }

  return (
    <div className="page">
      <h1>Categorías</h1>

      <div className="field">
        <input
          type="text"
          placeholder="Buscar una encuesta..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <form className="code-form" onSubmit={handleCode}>
        <input
          type="text"
          placeholder="¿Tienes un código?"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={6}
        />
        <button type="submit" className="secondary" disabled={!code.trim()}>
          Ir
        </button>
      </form>
      {codeError && <p className="error small">{codeError}</p>}

      {!active && (
        <div className="category-grid">
          {CATEGORIES.map((c) => (
            <button key={c.value} className="category-card" onClick={() => setCategory(c.value)}>
              <span className="category-card-emoji">{CATEGORY_EMOJI[c.value]}</span>
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      )}

      {active && (
        <>
          <div className="results-header">
            <span className="muted small">
              {category ? `Categoría: ${CATEGORIES.find((c) => c.value === category)?.label}` : "Resultados"}
            </span>
            <button
              className="link"
              onClick={() => {
                setSearch("");
                setCategory("");
              }}
            >
              ← Volver a categorías
            </button>
          </div>

          {error && <p className="error">{error}</p>}
          {!results && !error && <p className="muted">Buscando...</p>}
          {results && results.length === 0 && (
            <div className="empty-state">No encontramos ninguna encuesta.</div>
          )}
          {results && results.length > 0 && (
            <div className="poll-list">
              {results.map((p) => (
                <PollListItem key={p.id} poll={p} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
