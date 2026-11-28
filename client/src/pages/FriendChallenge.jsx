import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Flame, Copy, Share2 } from "lucide-react";

// IDs and answer order are part of the v1 invitation format.
const questions = {
  a: ["Tu cita fue increíble. Al llegar a casa ves que ya te dejó en mejores amigos. ¿Qué piensas?", "Le gusté. Me encanta.", "¿Cuánta gente habrá ahí?"],
  b: ["Tu mejor amiga besó a tu ex. Te lo cuenta al día siguiente. ¿Qué pesa más?", "Que me lo contara de frente", "Que esperara hasta después"],
  c: ["La persona que te gusta responde historias al instante, pero nunca propone verse. ¿Tu jugada?", "Le pongo día y hora", "Dejo de alimentar el chat"],
  d: ["Primera cita: hay química, pero habla fatal de todas sus exparejas. ¿Hay segunda?", "Una más para conocerle", "Ya escuché suficiente"],
  e: ["Tu pareja todavía guarda cartas de su primer amor. ¿Qué harías?", "Las dejaría en el cajón", "Preguntaría qué significan hoy"],
  f: ["Tu crush te pide consejo para conquistar a alguien. ¿Qué haces?", "Le digo que me gusta", "Le ayudo y observo qué pasa"],
  g: ["Tu mejor amigo te pide que cubras una mentira para cancelar una cita. ¿Le sigues el juego?", "Le cubro esta vez", "Que mande él el mensaje"],
  h: ["Te ofrecen leer un solo mensaje: ¿cuál abres?", "Lo primero que mi crush dijo de mí", "Lo último que mi ex dijo de mí"],
  i: ["Te llega un «¿sigues despierto?» de alguien que desapareció dos meses. ¿Qué respondes?", "«Depende, ¿qué pasó?»", "Mañana veo si sigo interesado"],
  j: ["Te etiquetan en una foto horrible donde tu cita sale espectacular. ¿Qué haces?", "La comparto igual", "Le mando otra para que elija"],
  k: ["Un amigo te presenta a alguien. Hay química… con quien hizo la presentación. ¿Qué haces?", "Se lo digo después en privado", "Me guardo esa complicación"],
  l: ["¿Qué te daría más curiosidad saber después de una primera cita?", "Qué contó en el grupo de amigos", "En qué momento quiso besarme"],
};

function draw() {
  const pool = Object.keys(questions);
  const ids = [];
  while (ids.length < 3) ids.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return ids.join("");
}

function decode(hash) {
  const match = /^#v1\.([a-l]{3})\.([01]{3})(?:\.([01]{3}))?$/.exec(hash);
  return match && new Set(match[1]).size === 3 ? match.slice(1) : null;
}

function ShareLink({ hash, result }) {
  const [status, setStatus] = useState("");
  const url = new URL(window.location.href);
  url.hash = hash;
  const title = result ? "Así respondimos los dos en Graficu" : "¿Qué tan parecido pensamos? Te reto a tres dilemas.";
  async function copy() {
    try { await navigator.clipboard.writeText(url.href); setStatus("Enlace copiado"); }
    catch { setStatus("Selecciona y copia el enlace"); }
  }
  return <div className="challenge-share">
    <p>{result ? "Envíale la comparación a quien te retó." : "Quien reciba el enlace podrá comparar tus respuestas después de jugar."}</p>
    {navigator.share && <button onClick={async () => {
      try { await navigator.share({ title, text: title, url: url.href }); }
      catch (err) { if (err.name !== "AbortError") await copy(); }
    }}><Share2 size={16} /> Compartir</button>}
    <button className="secondary" onClick={copy}><Copy size={16} /> Copiar enlace</button>
    {status && <small role="status">{status}</small>}
    {status.startsWith("Selecciona") && <input readOnly aria-label="Enlace del reto" value={url.href} onFocus={e => e.target.select()} />}
  </div>;
}

function Round({ invite }) {
  const [ids] = useState(() => invite?.[0] ?? draw());
  const [answers, setAnswers] = useState("");
  const other = invite?.[1];
  const both = invite?.[2] || answers;
  const done = both.length === 3;
  const comparison = done && Boolean(other);
  const agreed = [...both].filter((answer, i) => answer === other?.[i]).length;
  const id = ids[answers.length];
  return <section className="card challenge-card">
    <span className="badge"><Flame size={14} /> Reto entre amigos</span>
    {!done ? <>
      <p>Dilema {answers.length + 1} de 3</p><h1>{questions[id][0]}</h1>
      <div className="option-list">{questions[id].slice(1).map((label, i) =>
        <button className="secondary" key={label} onClick={() => setAnswers(answers + i)}>{label}</button>)}</div>
      {other && <small>Las respuestas de tu amigo se revelan al final.</small>}
    </> : comparison ? <>
      <h1>Coincidieron en {agreed} de 3</h1>
      {[...ids].map((key, i) => <article key={key}><h2>{questions[key][0]}</h2>
        {other[i] === both[i] ? <p>Ambos eligieron «{questions[key][1 + Number(both[i])]}».</p> : <>
          <p><strong>Quien retó</strong> · {questions[key][1 + Number(other[i])]}</p>
          <p><strong>Quien respondió</strong> · {questions[key][1 + Number(both[i])]}</p>
        </>}
      </article>)}
      <ShareLink hash={`v1.${ids}.${other}.${both}`} result />
    </> : <>
      <h1>¿Tu amigo elegiría lo mismo?</h1>
      <ShareLink hash={`v1.${ids}.${answers}`} />
    </>}
  </section>;
}

export default function FriendChallenge() {
  const { hash } = useLocation();
  const invite = decode(hash);
  const [round, setRound] = useState(0);
  return <main className="page challenge-page"><Link to="/">← Inicio</Link>
    {hash && !invite ? <p>Este enlace de reto está incompleto. <Link to="/reto">Empezar otro reto</Link></p>
      : <Round key={hash + ":" + round} invite={invite} />}
    {hash ? <Link to="/reto">Crear mi propio reto</Link> : <button className="link" onClick={() => setRound(round + 1)}>Cambiar los dilemas</button>}
  </main>;
}
