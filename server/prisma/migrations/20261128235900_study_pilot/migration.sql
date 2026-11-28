BEGIN;

-- Published percentages stay in the study catalog. Only native votes enter Vote.
INSERT INTO "Poll" ("id", "category", "question", "updatedAt") VALUES
  ('yougov-breakfast-2017', 'relatable', '¿Con qué frecuencia desayunas?', CURRENT_TIMESTAMP),
  ('yougov-pets-in-bed-2026', 'relatable', '¿Cuántas mascotas suelen dormir en la misma cama que tú?', CURRENT_TIMESTAMP),
  ('yougov-dentist-2025', 'relatable', 'Si fueras al dentista, ¿normalmente te cepillarías los dientes antes?', CURRENT_TIMESTAMP);

INSERT INTO "PollOption" ("id", "pollId", "label", "sortOrder") VALUES
  ('yougov-breakfast-2017-1', 'yougov-breakfast-2017', 'Todos los días', 0),
  ('yougov-breakfast-2017-2', 'yougov-breakfast-2017', 'De 4 a 6 veces por semana', 1),
  ('yougov-breakfast-2017-3', 'yougov-breakfast-2017', 'De 1 a 3 veces por semana', 2),
  ('yougov-breakfast-2017-4', 'yougov-breakfast-2017', 'Menos de una vez por semana', 3),
  ('yougov-pets-in-bed-2026-1', 'yougov-pets-in-bed-2026', 'Ninguna', 0),
  ('yougov-pets-in-bed-2026-2', 'yougov-pets-in-bed-2026', 'Una mascota', 1),
  ('yougov-pets-in-bed-2026-3', 'yougov-pets-in-bed-2026', 'Dos mascotas', 2),
  ('yougov-pets-in-bed-2026-4', 'yougov-pets-in-bed-2026', 'Tres mascotas', 3),
  ('yougov-pets-in-bed-2026-5', 'yougov-pets-in-bed-2026', 'Cuatro o más mascotas', 4),
  ('yougov-pets-in-bed-2026-6', 'yougov-pets-in-bed-2026', 'No lo sé', 5),
  ('yougov-dentist-2025-1', 'yougov-dentist-2025', 'Sí', 0),
  ('yougov-dentist-2025-2', 'yougov-dentist-2025', 'No', 1),
  ('yougov-dentist-2025-3', 'yougov-dentist-2025', 'No lo sé', 2);

COMMIT;
