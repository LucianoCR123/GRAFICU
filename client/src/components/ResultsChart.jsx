import { useState } from "react";
import { ChartBar, ChartPie, Columns3 } from "lucide-react";

const palette = ["#187360", "#7861b5", "#d47a44", "#427dab", "#bb5275", "#899340"];
const formats = [
  { name: "Barras", Icon: ChartBar },
  { name: "Anillo", Icon: ChartPie },
  { name: "Franja", Icon: Columns3 },
];

export default function ResultsChart({ data, totalVotes, initialView = "Barras", compact = false }) {
  const [view, setView] = useState(initialView);
  if (!totalVotes) return <p className="muted small">Todavía no hay votos para esta vista.</p>;

  const sum = data.reduce((total, row) => total + row.percent, 0);
  let offset = 0;
  const segments = data.map((row, index) => {
    const start = offset;
    offset += sum ? row.percent / sum * 100 : 0;
    return `${palette[index % palette.length]} ${start}% ${offset}%`;
  });
  const fill = segments.join(", ");
  return (
    <section className={`viz-panel ${compact ? "viz-compact" : ""}`} aria-label="Distribución de respuestas">
      <div className="viz-switch" role="group" aria-label="Tipo de gráfica">
        {formats.map(({ name, Icon }) => (
          <button key={name} type="button" aria-pressed={name === view} onClick={() => setView(name)}>
            <Icon size={16} aria-hidden="true" />{name}
          </button>
        ))}
      </div>
      {view === "Anillo" && sum > 0 && (
        <div className="viz-ring" aria-hidden="true" style={{ background: `conic-gradient(${fill})` }}>
          <div><strong>{totalVotes.toLocaleString("es-CO")}</strong><small>respuestas</small></div>
        </div>
      )}
      {view === "Franja" && sum > 0 && (
        <div className="viz-strip" aria-hidden="true" style={{ background: `linear-gradient(to right, ${fill})` }} />
      )}
      <ul className="viz-key">
        {data.map(({ id, label, percent }, index) => (
          <li key={id} style={{ "--series": palette[index % palette.length] }}>
            <span className="viz-dot" aria-hidden="true" /><span>{label}</span>
            <strong>{percent.toLocaleString("es-CO")} %</strong>
            {view === "Barras" && <div className="viz-track" aria-hidden="true"><i style={{ width: `${percent}%` }} /></div>}
          </li>
        ))}
      </ul>
    </section>
  );
}
