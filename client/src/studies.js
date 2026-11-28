export const studies = [
  {
    id: "pew-reading-2025", source: "Pew Research Center",
    question: "En los últimos 12 meses, ¿leíste o escuchaste al menos parte de un libro?",
    date: "6–16 de octubre de 2025", sample: 8046,
    url: "https://www.pewresearch.org/wp-content/uploads/sites/20/2026/04/S_26.04.09_books_topline.pdf",
    options: [["Sí", 75], ["Ninguno", 25]],
    note: "Pregunta adaptada a dos opciones. La fuente agrupa las respuestas por número de libros e incluye audiolibros. Menos del 0,5 % no respondió.",
  },
  {
    id: "gallup-season-2005", source: "Gallup",
    question: "¿Cuál es tu estación favorita del año?",
    date: "6–8 de junio de 2005", sample: 1002,
    url: "https://news.gallup.com/poll/16939/Most-Popular-Season-Coming-End.aspx",
    options: [["Primavera", 36], ["Otoño", 27], ["Verano", 25], ["Invierno", 11], ["Sin opinión", 1]],
    note: "Archivo histórico. Gallup hizo la pregunta abierta por teléfono y agrupó las respuestas.",
  },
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
  source: "YouGov",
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
