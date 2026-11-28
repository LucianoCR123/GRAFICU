export const studies = [
  {
    id: "yougov-breakfast-2017",
    question: "¿Con qué frecuencia desayunas?",
    date: "21 de septiembre de 2017",
    sample: 5101,
    url: "https://yougov.com/en-us/daily-results/20170921-0da2e-3",
    options: [
      ["Todos los días", 46],
      ["De 4 a 6 veces por semana", 20],
      ["De 1 a 3 veces por semana", 18],
      ["Menos de una vez por semana", 16],
    ],
  },
  {
    id: "yougov-pets-in-bed-2026",
    question: "¿Cuántas mascotas suelen dormir en la misma cama que tú?",
    date: "24 de julio de 2026",
    sample: 7559,
    url: "https://yougov.com/en-us/daily-results/20260724-6cd60-4",
    rounded: true,
    options: [
      ["Ninguna", 67],
      ["Una mascota", 20],
      ["Dos mascotas", 7],
      ["Tres mascotas", 2],
      ["Cuatro o más mascotas", 1],
      ["No lo sé", 2],
    ],
  },
  {
    id: "yougov-dentist-2025",
    question: "Si fueras al dentista, ¿normalmente te cepillarías los dientes antes?",
    date: "21 de mayo de 2025",
    sample: 4047,
    url: "https://yougov.com/en-us/daily-results/20250521-9bed2-1",
    options: [["Sí", 95], ["No", 3], ["No lo sé", 2]],
  },
].map((study) => ({
  ...study,
  options: study.options.map(([label, percent], index) => ({
    id: `${study.id}-${index + 1}`,
    label,
    percent,
  })),
}));

export function studyForPoll(id) {
  return studies.find((study) => study.id === id);
}
