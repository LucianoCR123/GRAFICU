import {
  GENDERS,
  EDUCATION,
  RELATIONSHIP_STATUS,
  SEXUALITY,
  POLITICAL_LEANING,
  RELIGION,
  labelFor,
} from "./constants";
import { COUNTRIES } from "./countries";

// Criterios de audiencia que usan listas cerradas (mismo orden que el
// formulario de "¿Para quién es esta encuesta?"). `profileField` es el campo
// del perfil que hay que tener lleno para poder dirigir por ese criterio:
// si quieres segmentar por religión, primero cuentas la tuya. `genders` no
// lo necesita porque el género es obligatorio al registrarse.
export const AUDIENCE_LISTS = [
  { key: "genders", label: "Género", options: GENDERS, profileField: null },
  { key: "education", label: "Educación", options: EDUCATION, profileField: "education" },
  {
    key: "relationshipStatus",
    label: "Estado civil",
    options: RELATIONSHIP_STATUS,
    profileField: "relationshipStatus",
  },
  { key: "sexuality", label: "Sexualidad", options: SEXUALITY, profileField: "sexuality" },
  {
    key: "politicalLeaning",
    label: "Orientación política",
    options: POLITICAL_LEANING,
    profileField: "politicalLeaning",
  },
  { key: "religion", label: "Religión", options: RELIGION, profileField: "religion" },
];

const GENDER_PHRASES = {
  mujer: "mujeres",
  hombre: "hombres",
  otro: "otro género",
  prefiero_no_decir: "quienes no dicen su género",
};

function countryName(code) {
  return COUNTRIES.find((c) => c.code === code)?.name ?? code;
}

export function hasAudience(audience) {
  if (!audience) return false;
  return Object.values(audience).some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v)));
}

// "Solo para mujeres · 18-30 años · Colombia"
export function describeAudience(audience) {
  if (!hasAudience(audience)) return "";
  const parts = [];

  if (audience.genders?.length) {
    parts.push(audience.genders.map((g) => GENDER_PHRASES[g] ?? g).join(" y "));
  }
  if (audience.minAge && audience.maxAge) parts.push(`${audience.minAge}-${audience.maxAge} años`);
  else if (audience.minAge) parts.push(`${audience.minAge}+ años`);
  else if (audience.maxAge) parts.push(`hasta ${audience.maxAge} años`);

  if (audience.countries?.length) parts.push(audience.countries.map(countryName).join(", "));
  if (audience.occupations?.length) parts.push(audience.occupations.join(", "));

  for (const { key, options } of AUDIENCE_LISTS) {
    if (key === "genders") continue;
    if (audience[key]?.length) parts.push(audience[key].map((v) => labelFor(options, v)).join(", "));
  }

  return `Solo para ${parts.join(" · ")}`;
}
