import { useState } from "react";
import { GENDERS, AGE_BRACKETS } from "../constants";
import { COUNTRIES } from "../countries";

const dimensions = [
  { id: "ageBracket", name: "Edad", options: AGE_BRACKETS.map(value => ({ value, label: value + " años" })) },
  { id: "country", name: "País", options: COUNTRIES.map(c => ({ value: c.code, label: c.name })) },
  { id: "gender", name: "Género", options: GENDERS },
];

export function describeFilters(filters) {
  return dimensions.map(d => d.options.find(o => o.value === filters[d.id])?.label).filter(Boolean).join(" · ");
}

export default function DemographicFilters({ filters, onChange }) {
  const [active, setActive] = useState("ageBracket");
  const dimension = dimensions.find(d => d.id === active);
  const summary = describeFilters(filters);
  return <section className="audience-picker" aria-label="Comparar grupos">
    <header><strong>Comparar grupos</strong>{summary && <button className="link" onClick={() => onChange({ country: "", gender: "", ageBracket: "" })}>Restablecer</button>}</header>
    <div className="dimension-tabs">{dimensions.map(d => <button type="button" key={d.id}
      aria-pressed={active === d.id} onClick={() => setActive(d.id)}>{d.name}{filters[d.id] ? " ✓" : ""}</button>)}</div>
    <label>{dimension.name}
      <select value={filters[active]} onChange={e => onChange({ ...filters, [active]: e.target.value })}>
        <option value="">Todos</option>{dimension.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
    <small>{summary ? "Global frente a " + summary : "Mostrando todos los votos"}</small>
  </section>;
}
