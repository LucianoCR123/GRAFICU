import { useState } from "react";
import { api } from "../api";
import { useAuth } from "../AuthContext";

// Un criterio de "¿para quién es?". Si exige un campo del perfil que el
// usuario todavia no lleno, en vez de las opciones muestra el candado con
// el select para llenarlo ahi mismo (sin perder el borrador de la encuesta).
export default function AudienceCriterion({ criterion, selected, onToggle }) {
  const { user, setUser } = useAuth();
  const { key, label, options, profileField } = criterion;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const locked = profileField && !user[profileField];

  async function fillProfileField(value) {
    if (!value) return;
    setSaving(true);
    setError("");
    try {
      const updated = await api.updateProfile({ [profileField]: value });
      setUser(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (locked) {
    return (
      <div className="field">
        <label>🔒 {label}</label>
        <div className="criterion-locked">
          <p className="muted small" style={{ marginTop: 0 }}>
            Para dirigir tu encuesta por {label.toLowerCase()}, primero cuéntanos la tuya.
          </p>
          <select
            defaultValue=""
            disabled={saving}
            onChange={(e) => fillProfileField(e.target.value)}
            aria-label={label}
          >
            <option value="" disabled>
              {saving ? "Guardando..." : `Elige tu ${label.toLowerCase()}`}
            </option>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <p className="privacy-note">
            🔒 Es completamente privado: nadie ve tu {label.toLowerCase()}. Solo se usa de forma anónima
            y agrupada para los resultados.
          </p>
          {error && <p className="error small">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="field">
      <label>{label}</label>
      <div className="audience-options">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`chip-toggle ${selected?.includes(o.value) ? "chip-toggle-active" : ""}`}
            onClick={() => onToggle(key, o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
