import crypto from "crypto";
import { prisma } from "../db.js";

// Sin O/0/I/1 para que no se confundan al dictarle el codigo a un amigo.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LENGTH = 6;

function randomCode() {
  const bytes = crypto.randomBytes(LENGTH);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export async function generateShareCode() {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = randomCode();
    const existing = await prisma.poll.findUnique({ where: { shareCode: code } });
    if (!existing) return code;
  }
  throw new Error("No se pudo generar un código único");
}
