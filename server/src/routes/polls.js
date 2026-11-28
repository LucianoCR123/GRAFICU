import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth, attachUserIfPresent } from "../middleware/auth.js";
import { CATEGORIES } from "../utils/constants.js";
import { aggregatePollResults } from "../utils/results.js";
import { anonCode } from "../utils/anon.js";
import { validateAudience, matchesAudience } from "../utils/audience.js";
import { generateShareCode } from "../utils/shareCode.js";

const router = Router();

// Shuffle Fisher-Yates — usado para que el feed de Inicio salga en un
// orden distinto cada vez, en vez de siempre por fecha de creacion.
function shuffle(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function serializePoll(poll, { myVote, canVote } = {}) {
  const totalVotes = poll._count.votes;
  return {
    id: poll.id,
    category: poll.category,
    question: poll.question,
    counterQuestion: poll.counterQuestion,
    requiredProfileField: poll.requiredProfileField,
    hasCounterQuestion: Boolean(poll.counterQuestion),
    totalVotes,
    createdAt: poll.createdAt,
    // percent: aproximado al momento en que cargo el feed, solo para la
    // vista previa borrosa antes de votar. Los resultados reales (con
    // filtros demograficos) siguen viniendo de GET /:id/results.
    options: poll.options.map((o) => ({
      id: o.id,
      label: o.label,
      percent: totalVotes ? Math.round((o._count.votesAsMain / totalVotes) * 1000) / 10 : 0,
    })),
    myVote: myVote ?? null,
    status: poll.status,
    shareCode: poll.shareCode,
    audience: poll.audience,
    canVote: canVote ?? null,
    case: poll.case
      ? { id: poll.case.id, title: poll.case.title, body: poll.case.body, sourceLinks: poll.case.sourceLinks || [] }
      : null,
  };
}

router.get("/", attachUserIfPresent, async (req, res) => {
  const { category, sort, search } = req.query;
  if (category && !CATEGORIES.includes(category)) {
    return res.status(400).json({ error: "Categoría inválida" });
  }

  // El feed publico solo muestra encuestas aprobadas; las pendientes o
  // rechazadas solo las ve su creador (en GET /:id) y el admin.
  const where = { status: "approved" };
  if (category) where.category = category;
  if (search) where.question = { contains: search, mode: "insensitive" };

  let polls = await prisma.poll.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      options: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { votesAsMain: true } } } },
      case: true,
      _count: { select: { votes: true } },
    },
  });

  // Si hay sesion, el feed solo trae lo que le aplica a esa persona. Sin
  // sesion no se puede evaluar el perfil (y de todos modos no pueden votar),
  // asi que se devuelven todas las aprobadas.
  if (req.user) {
    polls = polls.filter((p) => matchesAudience(req.user, p.audience).ok);
  }

  if (sort === "trending") {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentVotes = await prisma.vote.groupBy({
      by: ["pollId"],
      where: { createdAt: { gte: sevenDaysAgo } },
      _count: true,
    });
    const trendCount = Object.fromEntries(recentVotes.map((v) => [v.pollId, v._count]));
    polls.sort((a, b) => (trendCount[b.id] || 0) - (trendCount[a.id] || 0));
  } else if (!category && !search) {
    // Feed de Inicio: orden aleatorio en cada visita (no siempre lo mismo
    // por createdAt), con una encuesta de sexualidad siempre de primera —
    // es la que mas engancha. Categorias/busqueda y Tendencias mantienen
    // su propio orden intencional (no entran por el !category && !search).
    polls = shuffle(polls);
    const sexIndex = polls.findIndex((p) => p.category === "sexuality");
    if (sexIndex > 0) {
      const [sexPoll] = polls.splice(sexIndex, 1);
      polls.unshift(sexPoll);
    }
  }

  let myVotes = {};
  if (req.user) {
    const votes = await prisma.vote.findMany({
      where: { userId: req.user.id, pollId: { in: polls.map((p) => p.id) } },
    });
    myVotes = Object.fromEntries(
      votes.map((v) => [v.pollId, { optionId: v.optionId, counterOptionId: v.counterOptionId }])
    );
  }

  res.json(polls.map((p) => serializePoll(p, { myVote: myVotes[p.id] })));
});

router.get("/mine", requireAuth, async (req, res) => {
  const votes = await prisma.vote.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      poll: { select: { id: true, question: true, category: true, counterQuestion: true } },
      option: { select: { label: true } },
      counterOption: { select: { label: true } },
    },
  });

  res.json(
    votes.map((v) => ({
      pollId: v.poll.id,
      question: v.poll.question,
      category: v.poll.category,
      myAnswer: v.option.label,
      myCounterAnswer: v.counterOption?.label ?? null,
      votedAt: v.createdAt,
    }))
  );
});

// Encuestas que YO cree (con su estado y codigo para compartir).
router.get("/mine/created", requireAuth, async (req, res) => {
  const polls = await prisma.poll.findMany({
    where: { createdById: req.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      options: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { votesAsMain: true } } } },
      case: true,
      _count: { select: { votes: true } },
    },
  });
  res.json(polls.map((p) => serializePoll(p)));
});

// Resolver un codigo compartido. Aprobacion estricta: mientras no este
// aprobada, el codigo no sirve ni para el que la creo.
router.get("/code/:code", async (req, res) => {
  const poll = await prisma.poll.findUnique({
    where: { shareCode: req.params.code.trim().toUpperCase() },
    select: { id: true, status: true },
  });
  if (!poll || poll.status !== "approved") {
    return res.status(404).json({ error: "Código inválido o encuesta aún no aprobada" });
  }
  res.json({ id: poll.id });
});

// Crear una encuesta como usuario: entra a la cola de aprobacion.
router.post("/", requireAuth, async (req, res) => {
  const { category, question, options, counterQuestion, audience } = req.body || {};

  if (!category || !CATEGORIES.includes(category)) {
    return res.status(400).json({ error: "Categoría inválida" });
  }
  if (!question || !question.trim()) return res.status(400).json({ error: "Falta la pregunta" });
  if (question.trim().length > 300) return res.status(400).json({ error: "La pregunta es muy larga" });

  const cleanedOptions = (Array.isArray(options) ? options : [])
    .map((o) => (typeof o === "string" ? o.trim() : ""))
    .filter(Boolean);
  if (cleanedOptions.length < 2) return res.status(400).json({ error: "Se necesitan al menos 2 opciones" });
  if (cleanedOptions.length > 8) return res.status(400).json({ error: "Máximo 8 opciones" });

  const audienceError = validateAudience(audience);
  if (audienceError) return res.status(400).json({ error: audienceError });

  // Solo puedes segmentar por un campo opcional si tu propio perfil lo tiene
  // lleno (mismo candado que muestra la UI al crear).
  const gated = {
    education: "education",
    relationshipStatus: "relationshipStatus",
    sexuality: "sexuality",
    politicalLeaning: "politicalLeaning",
    religion: "religion",
    occupations: "occupation",
  };
  for (const [audienceKey, profileField] of Object.entries(gated)) {
    if (audience?.[audienceKey]?.length && !req.user[profileField]) {
      return res.status(400).json({
        error: `Completa ${profileField} en tu perfil para poder dirigir la encuesta por ese criterio`,
      });
    }
  }

  const hasAudience = audience && Object.values(audience).some((v) => (Array.isArray(v) ? v.length : v));
  const shareCode = await generateShareCode();

  const poll = await prisma.$transaction(async (tx) => {
    const created = await tx.poll.create({
      data: {
        category,
        question: question.trim(),
        counterQuestion: counterQuestion?.trim() || null,
        audience: hasAudience ? audience : null,
        status: "pending",
        createdById: req.user.id,
        shareCode,
      },
    });
    await tx.pollOption.createMany({
      data: cleanedOptions.map((label, index) => ({ pollId: created.id, label, sortOrder: index })),
    });
    return created;
  });

  res.status(201).json({ id: poll.id, shareCode: poll.shareCode, status: poll.status });
});

router.get("/:id", attachUserIfPresent, async (req, res) => {
  const poll = await prisma.poll.findUnique({
    where: { id: req.params.id },
    include: {
      options: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { votesAsMain: true } } } },
      case: true,
      _count: { select: { votes: true } },
    },
  });
  if (!poll) return res.status(404).json({ error: "Encuesta no encontrada" });

  // Una encuesta sin aprobar solo la puede ver quien la creo (para seguir su
  // estado) y el admin.
  if (poll.status !== "approved") {
    const isOwner = req.user && poll.createdById === req.user.id;
    if (!isOwner && !req.user?.isAdmin) {
      return res.status(404).json({ error: "Encuesta no encontrada" });
    }
  }

  let myVote = null;
  if (req.user) {
    const vote = await prisma.vote.findUnique({
      where: { pollId_userId: { pollId: poll.id, userId: req.user.id } },
    });
    if (vote) myVote = { optionId: vote.optionId, counterOptionId: vote.counterOptionId };
  }

  const canVote = req.user ? matchesAudience(req.user, poll.audience) : { ok: false, reason: "Inicia sesión para votar" };

  res.json(serializePoll(poll, { myVote, canVote }));
});

router.get("/:id/comments", async (req, res) => {
  const comments = await prisma.comment.findMany({
    where: { pollId: req.params.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, body: true, createdAt: true, userId: true },
  });

  const userIds = [...new Set(comments.map((c) => c.userId))];
  // ANONIMATO: solo usamos userId internamente para calcular el codigo y
  // buscar el voto — nunca sale en la respuesta.
  const votes = await prisma.vote.findMany({
    where: { pollId: req.params.id, userId: { in: userIds } },
    select: { userId: true, option: { select: { label: true } } },
  });
  const voteByUser = Object.fromEntries(votes.map((v) => [v.userId, v.option.label]));

  res.json(
    comments.map((c) => ({
      id: c.id,
      body: c.body,
      createdAt: c.createdAt,
      code: anonCode(c.userId, req.params.id),
      votedFor: voteByUser[c.userId] ?? null,
    }))
  );
});

router.post("/:id/comments", requireAuth, async (req, res) => {
  const { body } = req.body || {};
  if (!body || !body.trim()) return res.status(400).json({ error: "Falta el comentario" });
  if (body.trim().length > 500) return res.status(400).json({ error: "Máximo 500 caracteres" });

  const vote = await prisma.vote.findUnique({
    where: { pollId_userId: { pollId: req.params.id, userId: req.user.id } },
  });
  if (!vote) return res.status(403).json({ error: "Debes votar antes de comentar" });

  const comment = await prisma.comment.create({
    data: { pollId: req.params.id, userId: req.user.id, body: body.trim() },
  });

  res.status(201).json({
    id: comment.id,
    body: comment.body,
    createdAt: comment.createdAt,
    code: anonCode(req.user.id, req.params.id),
  });
});

router.get("/:id/results", async (req, res) => {
  const poll = await prisma.poll.findUnique({
    where: { id: req.params.id },
    include: { options: { orderBy: { sortOrder: "asc" } } },
  });
  if (!poll) return res.status(404).json({ error: "Encuesta no encontrada" });

  // ANONIMATO: solo seleccionamos atributos demograficos del usuario, nunca
  // id/email/passwordHash — este query nunca debe exponer identidad.
  const votes = await prisma.vote.findMany({
    where: { pollId: poll.id },
    select: {
      optionId: true,
      counterOptionId: true,
      user: { select: { gender: true, birthYear: true, country: true } },
    },
  });

  const { country, gender, ageBracket } = req.query;
  const results = aggregatePollResults(poll, votes, { country, gender, ageBracket });

  res.json({
    poll: {
      id: poll.id,
      question: poll.question,
      category: poll.category,
      counterQuestion: poll.counterQuestion,
      options: poll.options.map((o) => ({ id: o.id, label: o.label })),
    },
    ...results,
  });
});

router.post("/:id/votes", requireAuth, async (req, res) => {
  const { optionId, counterOptionId } = req.body || {};
  if (!optionId) return res.status(400).json({ error: "Falta la opción elegida" });

  if (!req.user.gender || !req.user.birthYear || !req.user.country) {
    return res.status(403).json({ error: "Completa tu perfil antes de votar" });
  }

  const poll = await prisma.poll.findUnique({
    where: { id: req.params.id },
    include: { options: true },
  });
  if (!poll) return res.status(404).json({ error: "Encuesta no encontrada" });

  if (poll.status !== "approved") {
    return res.status(403).json({ error: "Esta encuesta todavía no está aprobada" });
  }

  const audienceCheck = matchesAudience(req.user, poll.audience);
  if (!audienceCheck.ok) {
    return res.status(403).json({ error: audienceCheck.reason });
  }

  if (poll.requiredProfileField && !req.user[poll.requiredProfileField]) {
    return res.status(403).json({
      error: "Te falta completar un campo de tu perfil para votar en esta encuesta",
      requiredProfileField: poll.requiredProfileField,
    });
  }

  const validOptionIds = new Set(poll.options.map((o) => o.id));
  if (!validOptionIds.has(optionId)) {
    return res.status(400).json({ error: "Opción inválida" });
  }
  if (poll.counterQuestion) {
    if (!counterOptionId || !validOptionIds.has(counterOptionId)) {
      return res.status(400).json({ error: "Falta la respuesta a la pregunta de control" });
    }
  }

  try {
    const vote = await prisma.vote.create({
      data: {
        pollId: poll.id,
        userId: req.user.id,
        optionId,
        counterOptionId: poll.counterQuestion ? counterOptionId : null,
      },
    });
    res.status(201).json({ optionId: vote.optionId, counterOptionId: vote.counterOptionId });
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: "Ya votaste en esta encuesta" });
    }
    throw err;
  }
});

export default router;
