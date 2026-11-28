import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useGuestPreview } from "../GuestPreview";
import { AGE_BRACKETS } from "../constants";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { hasAudience } from "../audience";
import ResultsChart from "../components/ResultsChart";

export default function AgeDiscovery() {
  const { user, loading } = useAuth();
  const preview = useGuestPreview();
  const age = new Date().getFullYear() - user?.birthYear;
  const profileGroup = user?.birthYear && AGE_BRACKETS.find(range => {
    const [min, max] = range.replace("+", "").split("-").map(Number);
    return age >= min && age <= (max ?? Infinity);
  });
  const demo = !loading && !user && preview;
  const group = profileGroup || (demo ? "25-34" : "");
  const [polls, setPolls] = useState([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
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
  return <section className="page age-discovery">
    {group ? <p className="age-selector"><strong>{demo ? "Perfil de demostración" : "Tu grupo"} · {group} años</strong></p>
      : loading ? <p>Cargando perfil…</p> : <p><Link to={user ? "/perfil" : "/login"}>{user ? "Completa tu año de nacimiento" : "Entra con tu perfil"}</Link> para ver los resultados de tu edad.</p>}
    {error && <p role="alert">{error}</p>}
    {loaded && !polls.length && <p>Aún no hay preguntas disponibles.</p>}
    {group && <div className="age-stream" key={group}>
      {polls.map(poll => <AgeCard key={poll.id} poll={poll} group={group} />)}
    </div>}
  </section>;
}

function AgeCard({ poll, group }) {
  const element = useRef(null);
  const [nearby, setNearby] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!window.IntersectionObserver) {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearby(true);
        observer.disconnect();
      }
    }, { rootMargin: "300px" });
    observer.observe(element.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!nearby) return;
    let active = true;
    setError("");
    api.getResults(poll.id, { ageBracket: group }).then(data => {
      if (active) setResult({ id: poll.id, group, data: data.filtered, overall: data.overall });
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [poll, group, nearby]);
  const bucket = result?.id === poll?.id && result?.group === group ? result?.data : null;
  const leaders = bucket && bucket.totalVotes >= 5
    ? poll.options.filter(option => bucket.counts[option.id] === Math.max(...Object.values(bucket.counts)))
    : [];
  const leader = leaders.length === 1 ? leaders[0] : null;
  return <article className="card" ref={element}>
      {error && <p role="alert">{error}</p>}
      <span className="badge">{group} años · Graficu</span><h2>{poll.question}</h2>
      {bucket ? <><p>{bucket.totalVotes} respuestas acumuladas de este grupo</p>
        {leader && <p><strong>{leader.label}</strong> reúne el {bucket.percent[leader.id]} % en este grupo y el {result.overall.percent[leader.id]} % en toda la encuesta.</p>}
        {leaders.length > 1 && <p>Empate en primer lugar: {leaders.map(option => option.label).join(" · ")}.</p>}
        {bucket.totalVotes >= 5 ? <ResultsChart totalVotes={bucket.totalVotes} data={poll.options.map(o => ({...o, percent:bucket.percent[o.id] ?? 0}))} />
        : <p className="muted">A partir de cinco respuestas podrás ver la distribución.</p>}</> : !error && <p>Cargando resultados…</p>}
    </article>;
}
