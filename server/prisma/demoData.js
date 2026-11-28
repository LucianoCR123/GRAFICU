import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Todas las cuentas de demo usan este dominio para poder borrarlas de un
// solo golpe con `npm run demo:clear` sin tocar usuarios reales.
const DEMO_DOMAIN = "@graficu.demo";

const COUNTRIES = ["CO", "MX", "ES", "US", "AR", "IN", "BR", "CL"];
const GENDERS = ["mujer", "hombre", "otro", "prefiero_no_decir"];
const OCCUPATIONS = [
  "ingeniero de sistemas",
  "médico",
  "estudiante",
  "profesor",
  "diseñadora",
  "abogado",
  "contadora",
  "vendedor",
  "enfermera",
  "programador",
];
const EDUCATION = ["primaria", "secundaria", "tecnico", "universitario", "posgrado"];
const RELATIONSHIP = ["soltero", "en_pareja", "casado", "divorciado", "otro"];
const SEXUALITY = ["heterosexual", "homosexual", "bisexual", "otro", "prefiero_no_decir"];
const POLITICAL = ["izquierda", "centro", "derecha", "apolitico"];
const RELIGION = ["catolico", "cristiano", "musulman", "judio", "ateo_agnostico", "otro"];

// PRNG con semilla: los datos de demo salen iguales cada vez que se corre,
// asi es reproducible y comparable entre corridas.
let seed = 20260811;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function pick(list) {
  return list[Math.floor(random() * list.length)];
}
function pickWeighted(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function buildUsers(count) {
  const users = [];
  for (let i = 0; i < count; i++) {
    const gender = pickWeighted(GENDERS, [42, 42, 9, 7]);
    const country = pickWeighted(COUNTRIES, [30, 18, 12, 12, 8, 8, 7, 5]);
    const birthYear = 2026 - Math.floor(16 + random() * 45); // 16 a 60 años
    users.push({
      email: `demo${i + 1}${DEMO_DOMAIN}`,
      gender,
      birthYear,
      country,
      // La mayoria (no todos) completa los campos opcionales, como pasaria
      // en la vida real.
      occupation: random() < 0.75 ? pick(OCCUPATIONS) : null,
      education: random() < 0.7 ? pickWeighted(EDUCATION, [5, 20, 20, 40, 15]) : null,
      relationshipStatus: random() < 0.65 ? pick(RELATIONSHIP) : null,
      sexuality: random() < 0.6 ? pickWeighted(SEXUALITY, [70, 8, 10, 4, 8]) : null,
      politicalLeaning: random() < 0.6 ? pick(POLITICAL) : null,
      religion: random() < 0.55 ? pickWeighted(RELIGION, [35, 20, 5, 3, 30, 7]) : null,
    });
  }
  return users;
}

function ageOf(user) {
  return 2026 - user.birthYear;
}

// Sesgos por encuesta: devuelve el peso de cada opcion para ESE usuario, de
// forma que los filtros por genero/pais/edad muestren contrastes reales (que
// es justo lo que la app quiere hacer visible) en vez de ruido uniforme.
function optionWeights(question, options, user) {
  const label = (i) => options[i].label.toLowerCase();
  const weights = options.map(() => 10);
  const bump = (matcher, amount) => {
    options.forEach((o, i) => {
      if (o.label.toLowerCase().includes(matcher)) weights[i] += amount;
    });
  };

  const q = question.toLowerCase();
  const isWoman = user.gender === "mujer";
  const isMan = user.gender === "hombre";
  const young = ageOf(user) < 30;
  const latam = ["CO", "MX", "AR", "CL", "BR"].includes(user.country);

  if (q.includes("más fuerte")) {
    if (isMan) bump("los hombres", 35);
    if (isWoman) {
      bump("depende de la persona", 30);
      bump("las mujeres", 12);
    }
  } else if (q.includes("perro o gato")) {
    if (latam) bump("perro", 30);
    else bump("gato", 18);
    if (young) bump("ambos", 10);
  } else if (q.includes("izquierda o de derecha")) {
    if (user.politicalLeaning === "izquierda") bump("izquierda", 60);
    if (user.politicalLeaning === "derecha") bump("derecha", 60);
    if (user.politicalLeaning === "centro") bump("centro", 60);
    if (user.politicalLeaning === "apolitico") bump("apolítico", 60);
    if (young) bump("izquierda", 12);
  } else if (q.includes("iphone o android")) {
    if (user.country === "US") bump("iphone", 35);
    else bump("android", 30);
    if (young) bump("iphone", 12);
  } else if (q.includes("asistente de inteligencia")) {
    bump("chatgpt", 40);
    if (user.occupation?.includes("programador") || user.occupation?.includes("ingeniero")) bump("claude", 25);
  } else if (q.includes("piensan en sexo")) {
    if (isMan) bump("sí, mucho más", 25);
    if (isWoman) {
      bump("no, es igual", 22);
      bump("sí, un poco más", 12);
    }
  } else if (q.includes("fingido un orgasmo")) {
    if (isWoman) bump("sí", 45);
    if (isMan) bump("no", 30);
  } else if (q.includes("universidad vale la pena")) {
    if (["universitario", "posgrado"].includes(user.education)) bump("sí, totalmente", 30);
    else bump("depende de la carrera", 25);
  } else if (q.includes("inteligencia artificial le va a quitar")) {
    if (user.occupation?.includes("programador") || user.occupation?.includes("diseñad")) {
      bump("sí, ya está pasando", 28);
    } else bump("no sé", 15);
  } else if (q.includes("pena de muerte")) {
    if (user.politicalLeaning === "derecha") bump("sí", 35);
    if (user.politicalLeaning === "izquierda") bump("no", 40);
  } else if (q.includes("gobierno de tu país")) {
    bump("no", 25);
    if (user.politicalLeaning === "apolitico") bump("más o menos", 20);
  } else if (q.includes("serie favorita de netflix")) {
    if (young) bump("stranger things", 25);
    if (latam) bump("la casa de papel", 25);
  } else if (q.includes("plataforma de streaming")) {
    bump("netflix", 40);
    if (user.country === "US") bump("hbo max", 15);
  } else if (q.includes("red social")) {
    if (young) bump("tiktok", 35);
    else bump("facebook", 25);
    bump("instagram", 20);
  } else if (q.includes("mejor consola")) {
    if (latam) bump("playstation", 30);
    if (user.country === "US") bump("xbox", 20);
  } else if (q.includes("mejor día de la semana")) {
    bump("viernes", 25);
    bump("sábado", 20);
  } else if (q.includes("abuso de poder")) {
    if (isWoman) bump("sí", 35);
    if (isMan) bump("depende de las circunstancias", 22);
  } else if (q.includes("consecuencias legales")) {
    if (isWoman) bump("sí, debería ser penalizado", 30);
    if (isMan) bump("depende de la diferencia de poder", 25);
  } else if (q.includes("miedo a perder el trabajo")) {
    if (isWoman) bump("sí, lo invalida", 32);
    if (isMan) bump("depende del caso", 20);
  } else if (q.includes("pornografía")) {
    if (isMan) bump("sí", 45);
    if (isWoman) bump("no", 25);
  } else if (q.includes("infiel")) {
    bump("no", 30);
  } else if (q.includes("virginidad")) {
    if (young) bump("15-17", 18);
    bump("18-21", 22);
    // --- Identificado: el chiste es que "sí, a mi tambien" gana siempre ---
  } else if (q.includes("no viste a alguien conocido")) {
    bump("sí, todo el tiempo", 35);
  } else if (q.includes("discusiones imaginarias en la ducha")) {
    bump("sí, constantemente", 30);
    bump("a veces", 15);
  } else if (q.includes("tu vida es una película")) {
    bump("sí, soy el protagonista", 32);
  } else if (q.includes("perfiles viejos de un ex")) {
    bump("sí, lo admito", 25);
    bump("de vez en cuando", 15);
  } else if (q.includes("reído solo en la calle")) {
    bump("sí, todo el tiempo", 38);
  } else if (q.includes("entendiste un chiste")) {
    bump("sí, seguido", 30);
    bump("a veces", 15);
  } else if (q.includes("like por accidente")) {
    bump("sí, pánico total", 28);
    bump("todavía no, pero le tengo miedo a eso", 20);
  } else if (q.includes("hablas con tu mascota")) {
    bump("sí, todos los días", 40);
  } else if (q.includes("cancelas un plan")) {
    bump("sí, siempre", 35);
  } else if (q.includes("canción completa en un idioma")) {
    bump("más o menos, invento partes", 30);
  }

  // Un poco de ruido para que no quede todo demasiado limpio.
  return weights.map((w) => w + random() * 6);
}

// Para las encuestas con pregunta de control: que tan seguido la gente
// responde distinto (o sea, "miente") — es el numero interesante de la app.
function inconsistencyRate(question) {
  const q = question.toLowerCase();
  if (q.includes("izquierda o de derecha")) return 0.28;
  if (q.includes("pornografía")) return 0.55;
  if (q.includes("infiel")) return 0.5;
  if (q.includes("fingido un orgasmo")) return 0.45;
  if (q.includes("pena de muerte")) return 0.35;
  return 0.3;
}

async function seedDemo() {
  const polls = await prisma.poll.findMany({
    where: { status: "approved" },
    include: { options: { orderBy: { sortOrder: "asc" } } },
  });
  if (polls.length === 0) {
    console.log("No hay encuestas aprobadas — corre primero `npm run seed`.");
    return;
  }

  const userData = buildUsers(70);
  const passwordHash = await bcrypt.hash("demo-graficu-2026", 10);

  let createdUsers = 0;
  const users = [];
  for (const data of userData) {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      users.push(existing);
      continue;
    }
    users.push(await prisma.user.create({ data: { ...data, passwordHash } }));
    createdUsers++;
  }
  console.log(`Usuarios de demo: ${createdUsers} nuevos (${users.length} en total)`);

  let votes = 0;
  for (const user of users) {
    for (const poll of polls) {
      // Respeta las mismas reglas que la app: campo de perfil requerido y
      // audiencia dirigida.
      if (poll.requiredProfileField && !user[poll.requiredProfileField]) continue;
      if (poll.audience) continue;
      if (random() > 0.72) continue; // no todos votan en todo

      const existing = await prisma.vote.findUnique({
        where: { pollId_userId: { pollId: poll.id, userId: user.id } },
      });
      if (existing) continue;

      const weights = optionWeights(poll.question, poll.options, user);
      const option = pickWeighted(poll.options, weights);

      let counterOptionId = null;
      if (poll.counterQuestion) {
        const lies = random() < inconsistencyRate(poll.question);
        const others = poll.options.filter((o) => o.id !== option.id);
        counterOptionId = lies && others.length ? pick(others).id : option.id;
      }

      await prisma.vote.create({
        data: { pollId: poll.id, userId: user.id, optionId: option.id, counterOptionId },
      });
      votes++;
    }
  }
  console.log(`Votos creados: ${votes}`);

  // Unos pocos comentarios, solo en encuestas livianas (nada sensible).
  const COMMENTS = {
    "¿Perro o gato?": [
      "Los perros te reciben como si no te vieran hace años, no hay debate.",
      "Gato, cero drama y son independientes.",
      "Tuve los dos y sinceramente cada uno tiene lo suyo.",
    ],
    "¿iPhone o Android?": [
      "Android por precio/calidad, sin discusión.",
      "Cambié a iPhone por las fotos y no vuelvo.",
      "La verdad ya los dos hacen lo mismo.",
    ],
    "¿Cuál es el mejor día de la semana?": [
      "Viernes obvio, todavía tienes todo el fin por delante.",
      "Sábado, el viernes uno llega muerto del trabajo.",
    ],
  };

  let comments = 0;
  for (const [question, bodies] of Object.entries(COMMENTS)) {
    const poll = polls.find((p) => p.question === question);
    if (!poll) continue;
    for (const body of bodies) {
      const voters = await prisma.vote.findMany({
        where: { pollId: poll.id, userId: { in: users.map((u) => u.id) } },
        select: { userId: true },
      });
      if (!voters.length) continue;
      const userId = pick(voters).userId;
      const already = await prisma.comment.findFirst({ where: { pollId: poll.id, body } });
      if (already) continue;
      await prisma.comment.create({ data: { pollId: poll.id, userId, body } });
      comments++;
    }
  }
  console.log(`Comentarios creados: ${comments}`);
}

async function clearDemo() {
  const deleted = await prisma.user.deleteMany({ where: { email: { endsWith: DEMO_DOMAIN } } });
  console.log(`Usuarios de demo borrados: ${deleted.count} (sus votos y comentarios se borran en cascada)`);
}

const mode = process.argv[2] === "clear" ? clearDemo : seedDemo;
mode()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
