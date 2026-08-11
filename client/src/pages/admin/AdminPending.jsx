import { useEffect, useState } from "react";
import { api } from "../../api";
import { labelFor, CATEGORIES } from "../../constants";
import { describeAudience, hasAudience } from "../../audience";

export default function AdminPending() {
  const [polls, setPolls] = useState(null);
  const [error, setError] = useState("");

  function reload() {
    api.adminPendingPolls().then(setPolls).catch((err) => setError(err.message));
  }

  useEffect(reload, []);

  async function setStatus(id, status) {
    try {
      await api.adminSetPollStatus(id, status);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1>Pendientes de aprobación</h1>
      <p className="muted small">Encuestas que crearon los usuarios. Hasta que las apruebes no salen al feed ni funciona su código.</p>

      {error && <p className="error">{error}</p>}
      {!polls && <p className="muted">Cargando...</p>}
      {polls && polls.length === 0 && <div className="empty-state">No hay nada pendiente.</div>}

      {polls && polls.length > 0 && (
        <div className="admin-table">
          {polls.map((p) => (
            <div className="card" key={p.id} style={{ marginBottom: "1rem" }}>
              <div className="results-header">
                <h2 style={{ margin: 0 }}>{p.question}</h2>
                <div className="admin-row-actions">
                  <button onClick={() => setStatus(p.id, "approved")}>Aprobar</button>
                  <button className="danger" onClick={() => setStatus(p.id, "rejected")}>
                    Rechazar
                  </button>
                </div>
              </div>

              <div className="muted small">
                {labelFor(CATEGORIES, p.category)} · enviada por {p.createdByEmail ?? "usuario borrado"} ·
                código {p.shareCode}
              </div>

              {p.counterQuestion && (
                <p className="muted small">Pregunta de control: {p.counterQuestion}</p>
              )}

              {hasAudience(p.audience) && (
                <p className="small" style={{ fontWeight: 600 }}>
                  {describeAudience(p.audience)}
                </p>
              )}

              <ul className="admin-option-list">
                {p.options.map((o) => (
                  <li key={o.id}>{o.label}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
