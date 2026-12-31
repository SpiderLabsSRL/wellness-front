// Horas "HH:MM" (24 h) para el selector de horario.

const aHora = (minutos: number) =>
  `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;

// Todo el día cada 30 minutos: "00:00", "00:30", ... "23:30"
export const HORAS_CADA_MEDIA = Array.from({ length: 48 }, (_, i) => aHora(i * 30));

/**
 * Interpreta lo que se escribe a mano: "7", "7:15", "715", "7:15 pm", "19:15".
 * Devuelve las horas posibles, la más probable primero; vacío si no es una hora.
 * Sin AM/PM hay dos opciones: manda el turno de la hora actual del campo y, si
 * está vacío, el horario de atención (5 a 11 = mañana, 12 a 4 = tarde).
 */
export const interpretarHora = (texto: string, actual = ""): string[] => {
  const m = texto
    .trim()
    .toLowerCase()
    .replace(/[\s.]/g, "")
    .match(/^(\d{1,2}):?(\d{2})?(am|pm|a|p)?$/);
  if (!m) return [];
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (h > 23 || min > 59) return [];

  const turno = m[3]?.[0];
  if (h === 0 || h > 12) return turno === "a" && h > 12 ? [] : [aHora(h * 60 + min)];

  const am = aHora((h % 12) * 60 + min);
  const pm = aHora(((h % 12) + 12) * 60 + min);
  if (turno) return [turno === "a" ? am : pm];

  const primeroPm = actual ? Number(actual.split(":")[0]) >= 12 : h === 12 || h < 5;
  return primeroPm ? [pm, am] : [am, pm];
};
