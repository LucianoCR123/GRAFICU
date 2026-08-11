import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { CATEGORIES, PROFILE_FIELDS } from "../utils/constants.js";

const router = Router();
router.use(requireAuth, requireAdmin);

// Listado completo para el admin: incluye pendientes y rechazadas, que el
// GET /api/polls publico nunca devuelve.
router.get("/", async (_req, res) => {
  const polls = await prisma.poll.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      case: { select: { title: true } },
      _count: { select: { votes: true } },
    },
  });

  res.json(
    polls.map((p) => ({
      id: p.id,
      category: p.category,
      question: p.question,
      status: p.status,
      shareCode: p.shareCode,
      audience: p.audience,
      requiredProfileField: p.requiredProfileField,
      hasCounterQuestion: Boolean(p.counterQuestion),
      totalVotes: p._count.votes,
      case: p.case ? { title: p.case.title } : null,
    }))
  );
});

// Cola de moderacion: aca SI se muestra quien la creo (es la vista privada
// del admin, no una vista publica).
router.get("/pending", async (_req, res) => {
  const polls = await prisma.poll.findMany({
    where: { status: "pending" },
    orderBy: { createdAt: "asc" },
    include: {
      options: { orderBy: { sortOrder: "asc" } },
      createdBy: { select: { email: true } },
    },
  });

  res.json(
    polls.map((p) => ({
      id: p.id,
      category: p.category,
      question: p.question,
      counterQuestion: p.counterQuestion,
      audience: p.audience,
      shareCode: p.shareCode,
      createdAt: p.createdAt,
      createdByEmail: p.createdBy?.email ?? null,
      options: p.options.map((o) => ({ id: o.id, label: o.label })),
    }))
  );
});

router.patch("/:id/status", async (req, res) => {
  const { status } = req.body || {};
  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Estado inválido" });
  }
  await prisma.poll.update({ where: { id: req.params.id }, data: { status } });
  res.json({ ok: true });
});

function validateOptions(options) {
  if (!Array.isArray(options)) return "Faltan las opciones";
  const cleaned = options.map((o) => (typeof o === "string" ? o.trim() : "")).filter(Boolean);
  if (cleaned.length < 2) return "Se necesitan al menos 2 opciones";
  return null;
}

router.post("/", async (req, res) => {
  const { category, question, options, counterQuestion, requiredProfileField, caseId } = req.body || {};

  if (!category || !CATEGORIES.includes(category)) {
    return res.status(400).json({ error: "Categoría inválida" });
  }
  if (!question || !question.trim()) {
    return res.status(400).json({ error: "Falta la pregunta" });
  }
  if (requiredProfileField && !PROFILE_FIELDS.includes(requiredProfileField)) {
    return res.status(400).json({ error: "Campo de perfil requerido inválido" });
  }
  if (caseId) {
    const caseExists = await prisma.case.findUnique({ where: { id: caseId } });
    if (!caseExists) return res.status(400).json({ error: "Caso inválido" });
  }
  const optionsError = validateOptions(options);
  if (optionsError) return res.status(400).json({ error: optionsError });

  const cleanedOptions = options.map((o) => o.trim()).filter(Boolean);

  const poll = await prisma.$transaction(async (tx) => {
    const created = await tx.poll.create({
      data: {
        category,
        question: question.trim(),
        counterQuestion: counterQuestion?.trim() || null,
        requiredProfileField: requiredProfileField || null,
        caseId: caseId || null,
      },
    });
    await tx.pollOption.createMany({
      data: cleanedOptions.map((label, index) => ({ pollId: created.id, label, sortOrder: index })),
    });
    return created;
  });

  res.status(201).json({ id: poll.id });
});

router.patch("/:id", async (req, res) => {
  const { category, question, counterQuestion, options, requiredProfileField, caseId } = req.body || {};

  const poll = await prisma.poll.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { votes: true } } },
  });
  if (!poll) return res.status(404).json({ error: "Encuesta no encontrada" });

  const data = {};
  if (category !== undefined) {
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: "Categoría inválida" });
    data.category = category;
  }
  if (question !== undefined) {
    if (!question.trim()) return res.status(400).json({ error: "Falta la pregunta" });
    data.question = question.trim();
  }
  if (counterQuestion !== undefined) {
    data.counterQuestion = counterQuestion?.trim() || null;
  }
  if (requiredProfileField !== undefined) {
    if (requiredProfileField && !PROFILE_FIELDS.includes(requiredProfileField)) {
      return res.status(400).json({ error: "Campo de perfil requerido inválido" });
    }
    data.requiredProfileField = requiredProfileField || null;
  }
  if (caseId !== undefined) {
    if (caseId) {
      const caseExists = await prisma.case.findUnique({ where: { id: caseId } });
      if (!caseExists) return res.status(400).json({ error: "Caso inválido" });
    }
    data.caseId = caseId || null;
  }

  if (options !== undefined) {
    if (poll._count.votes > 0) {
      return res.status(409).json({ error: "No se pueden editar las opciones de una encuesta con votos" });
    }
    const optionsError = validateOptions(options);
    if (optionsError) return res.status(400).json({ error: optionsError });
    const cleanedOptions = options.map((o) => o.trim()).filter(Boolean);

    await prisma.$transaction(async (tx) => {
      await tx.poll.update({ where: { id: poll.id }, data });
      await tx.pollOption.deleteMany({ where: { pollId: poll.id } });
      await tx.pollOption.createMany({
        data: cleanedOptions.map((label, index) => ({ pollId: poll.id, label, sortOrder: index })),
      });
    });
    return res.json({ ok: true });
  }

  await prisma.poll.update({ where: { id: poll.id }, data });
  res.json({ ok: true });
});

router.delete("/:id", async (req, res) => {
  await prisma.poll.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

export default router;
