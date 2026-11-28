import { useEffect, useState } from "react";
import { AGE_BRACKETS } from "../constants";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { hasAudience } from "../audience";
import ResultsChart from "../components/ResultsChart";

export default function AgeDiscovery() {
  const { user } = useAuth();
  const age = new Date().getFullYear() - user?.birthYear;
  const profileGroup = user?.birthYear && AGE_BRACKETS.find(range => {
    const [min, max] = range.replace("+", "").split("-").map(Number);
    return age >= min && age <= (max ?? Infinity);
  });
  const [choice, choose] = useState("");
  const group = choice || profileGroup || "";
  const [polls, setPolls] = useState([]);
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const poll = polls[index];
  useEffect(() => {
    let active = true;
    api.listPolls({ sort: "trending" }).then(data => {
      if (active) {
        setPolls(data.filter(p => !p.requiredProfileField && !hasAudience(p.audience) && p.totalVotes && p.category !== "sexuality"));
        setLoaded(true);
      }
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!poll || !group) return;
    let active = true;
    setError("");
    api.getResults(poll.id, { ageBracket: group }).then(data => {
      if (active) setResult({ id: poll.id, group, data: data.filtered, overall: data.overall });
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [poll, group]);
  const bucket = result?.id === poll?.id && result?.group === group ? result?.data : null;
  const leaders = bucket && bucket.totalVotes >= 5
    ? poll.options.filter(option => bucket.counts[option.id] === Math.max(...Object.values(bucket.counts)))
    : [];
  const leader = leaders.length === 1 ? leaders[0] : null;
  return <section className="page age-discovery">
    <label>Elige tu grupo de edad<select value={group} onChange={e => choose(e.target.value)}>
      <option value="" disabled>Selecciona un rango</option>{AGE_BRACKETS.map(r => <option key={r} value={r}>{r} años</option>)}
    </select></label>
    {error && <p role="alert">{error}</p>}
    {loaded && !poll && <p>Aún no hay preguntas disponibles.</p>}
    {group && poll && <article className="card">
      <span className="badge">{group} años · Graficu</span><h2>{poll.question}</h2>
      {bucket ? <><p>{bucket.totalVotes} respuestas acumuladas de este grupo</p>
        {leader && <p><strong>{leader.label}</strong> reúne el {bucket.percent[leader.id]} % en este grupo y el {result.overall.percent[leader.id]} % en toda la encuesta.</p>}
        {leaders.length > 1 && <p>Empate en primer lugar: {leaders.map(option => option.label).join(" · ")}.</p>}
        {bucket.totalVotes >= 5 ? <ResultsChart totalVotes={bucket.totalVotes} data={poll.options.map(o => ({...o, percent:bucket.percent[o.id] ?? 0}))} />
        : <p className="muted">A partir de cinco respuestas podrás ver la distribución.</p>}</> : !error && <p>Cargando resultados…</p>}
      {polls.length > 1 && <button onClick={() => setIndex((index + 1) % polls.length)}>Otra pregunta</button>}
    </article>}
  </section>;
}
