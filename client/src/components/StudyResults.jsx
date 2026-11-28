import ResultsChart from "./ResultsChart";

const formatNumber = new Intl.NumberFormat("es-CO");

export default function StudyResults({ study, community, myOptionId, guess, preview = false }) {
  const highest = Math.max(...study.options.map((option) => option.percent));
  const leaders = study.options.filter((option) => option.percent === highest);
  const mine = study.options.find((option) => option.id === myOptionId);
  const guessed = study.options.find((option) => option.id === guess);

  return (
    <div className="study-results">
      {mine && <p className="success">Tu respuesta: {mine.label}</p>}
      {guessed && (
        <p role="status">
          {leaders.some((option) => option.id === guess) ? "¡Acertaste! " : `Predijiste «${guessed.label}». `}
          {leaders.map((option) => option.label).join(" y ")} · {highest} % en {study.source}.
        </p>
      )}
      <p className="study-source muted">
        {study.source} · {formatNumber.format(study.sample)} adultos de EE. UU. · {study.date}
      </p>
      <ResultsChart data={study.options} totalVotes={study.sample} initialView="Anillo" />
      <table className="study-table">
        <thead>
          <tr>
            <th scope="col">Respuesta</th>
            <th scope="col">{study.source}</th>
            <th scope="col">{preview ? "Tu voto" : "Graficu"}</th>
          </tr>
        </thead>
        <tbody>
          {study.options.map((option) => (
            <tr key={option.id}>
              <th scope="row">{option.label}</th>
              <td>{option.percent} %</td>
              <td>{community ? `${community.counts[option.id] ?? 0} de ${community.totalVotes}` : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {study.note && <p className="muted small">{study.note}</p>}
      {study.rounded && <p className="muted small">Los porcentajes publicados pueden no sumar 100 % por redondeo.</p>}
      <a href={study.url} target="_blank" rel="noreferrer">Ver encuesta original</a>
    </div>
  );
}
