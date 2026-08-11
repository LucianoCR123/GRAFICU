import {
  GENDERS,
  EDUCATION,
  RELATIONSHIP_STATUS,
  SEXUALITY,
  POLITICAL_LEANING,
  RELIGION,
} from "./constants.js";

// Criterios con lista cerrada de valores validos. "occupations" va aparte
// porque en el perfil la ocupacion es texto libre.
const LIST_CRITERIA = {
  genders: { field: "gender", valid: GENDERS },
  education: { field: "education", valid: EDUCATION },
  relationshipStatus: { field: "relationshipStatus", valid: RELATIONSHIP_STATUS },
  sexuality: { field: "sexuality", valid: SEXUALITY },
  politicalLeaning: { field: "politicalLeaning", valid: POLITICAL_LEANING },
  religion: { field: "religion", valid: RELIGION },
};

const LABELS = {
  mujer: "mujeres",
  hombre: "hombres",
  otro: "otro género",
  prefiero_no_decir: "quienes prefieren no decir su género",
};

function isNonEmptyList(value) {
  return Array.isArray(value) && value.length > 0;
}

export function validateAudience(audience) {
  if (audience === undefined || audience === null) return null;
  if (typeof audience !== "object" || Array.isArray(audience)) return "Audiencia inválida";

  for (const [key, { valid }] of Object.entries(LIST_CRITERIA)) {
    const value = audience[key];
    if (value === undefined || value === null) continue;
    if (!Array.isArray(value)) return `${key} debe ser una lista`;
    for (const item of value) {
      if (!valid.includes(item)) return `Valor inválido en ${key}: ${item}`;
    }
  }

  if (audience.countries !== undefined && audience.countries !== null) {
    if (!Array.isArray(audience.countries)) return "countries debe ser una lista";
    for (const code of audience.countries) {
      if (typeof code !== "string" || code.length !== 2) return `País inválido: ${code}`;
    }
  }

  if (audience.occupations !== undefined && audience.occupations !== null) {
    if (!Array.isArray(audience.occupations)) return "occupations debe ser una lista";
    for (const occ of audience.occupations) {
      if (typeof occ !== "string" || !occ.trim()) return "Ocupación inválida";
    }
  }

  for (const key of ["minAge", "maxAge"]) {
    const value = audience[key];
    if (value === undefined || value === null) continue;
    if (!Number.isInteger(value) || value < 13 || value > 120) return `${key} inválido`;
  }
  if (audience.minAge && audience.maxAge && audience.minAge > audience.maxAge) {
    return "La edad mínima no puede ser mayor que la máxima";
  }

  return null;
}

// Frase corta para el mensaje de "esta encuesta es solo para ...".
export function describeAudience(audience) {
  if (!audience) return "";
  const parts = [];

  if (isNonEmptyList(audience.genders)) {
    parts.push(audience.genders.map((g) => LABELS[g] ?? g).join(" y "));
  }
  if (audience.minAge || audience.maxAge) {
    if (audience.minAge && audience.maxAge) parts.push(`de ${audience.minAge} a ${audience.maxAge} años`);
    else if (audience.minAge) parts.push(`de ${audience.minAge} años en adelante`);
    else parts.push(`de hasta ${audience.maxAge} años`);
  }
  if (isNonEmptyList(audience.countries)) parts.push(`en ${audience.countries.join(", ")}`);
  if (isNonEmptyList(audience.occupations)) parts.push(`que trabajen en ${audience.occupations.join(", ")}`);
  for (const key of Object.keys(LIST_CRITERIA)) {
    if (key === "genders") continue;
    if (isNonEmptyList(audience[key])) parts.push(audience[key].join(", "));
  }

  return parts.join(", ");
}

// Devuelve { ok, reason }. reason solo viene cuando ok === false.
export function matchesAudience(user, audience) {
  if (!audience) return { ok: true };
  if (!user) return { ok: false, reason: "Inicia sesión para votar" };

  const fail = () => ({
    ok: false,
    reason: `Esta encuesta es solo para ${describeAudience(audience)}`,
  });

  for (const [key, { field }] of Object.entries(LIST_CRITERIA)) {
    if (!isNonEmptyList(audience[key])) continue;
    if (!user[field] || !audience[key].includes(user[field])) return fail();
  }

  if (isNonEmptyList(audience.countries) && !audience.countries.includes(user.country)) {
    return fail();
  }

  if (audience.minAge || audience.maxAge) {
    const age = new Date().getFullYear() - user.birthYear;
    if (audience.minAge && age < audience.minAge) return fail();
    if (audience.maxAge && age > audience.maxAge) return fail();
  }

  if (isNonEmptyList(audience.occupations)) {
    const userOcc = (user.occupation || "").trim().toLowerCase();
    if (!userOcc) return fail();
    // La ocupacion del perfil es texto libre, asi que "ingeniero" tiene que
    // casar con "ingeniero de sistemas" (y viceversa).
    const matches = audience.occupations.some((occ) => {
      const target = occ.trim().toLowerCase();
      return userOcc.includes(target) || target.includes(userOcc);
    });
    if (!matches) return fail();
  }

  return { ok: true };
}
