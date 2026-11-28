export default function MajorityGuess({ options, onReveal, question = "¿Cuál crees que fue la opción más votada por los demás?" }) {
  return (
    <div className="majority-guess" role="group" aria-label="Adivina la mayoría">
      <span className="badge">Adivina la mayoría</span>
      <p>{question}</p>
      <div className="option-list">
        {options.map((option) => (
          <button key={option.id} type="button" className="secondary" onClick={() => onReveal(option.id)}>
            {option.label}
          </button>
        ))}
      </div>
      <button type="button" className="link" onClick={() => onReveal(null)}>
        Ver resultados sin adivinar
      </button>
    </div>
  );
}

export function MajorityGuessResult({ options, bucket, guess, myOptionId }) {
  const otherCounts = options.map((option) => ({
    ...option,
    count: Math.max(0, (bucket.counts[option.id] ?? 0) - Number(option.id === myOptionId)),
  }));
  const highest = Math.max(0, ...otherCounts.map(({ count }) => count));
  const leaders = otherCounts.filter(({ count }) => count === highest);
  const guessedLabel = options.find(({ id }) => id === guess)?.label;

  let outcome;
  if (!highest) {
    outcome = "Cuando alguien más vote, habrá respuestas con las que comparar.";
  } else if (leaders.length > 1) {
    outcome = `Hay un empate entre ${leaders.map(({ label }) => label).join(" y ")}.`;
  } else {
    outcome = leaders[0].id === guess
      ? `¡Acertaste! «${leaders[0].label}» va en cabeza entre los demás votos.`
      : `«${leaders[0].label}» va en cabeza entre los demás votos.`;
  }

  return <p className="small" role="status">Predijiste «{guessedLabel}». {outcome}</p>;
}
