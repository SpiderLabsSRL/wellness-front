/**
 * Convierte una fecha de solo día que llega del servidor ("2026-01-31" o
 * "2026-01-31T00:00:00.000Z") a ese mismo día en hora local.
 * `new Date(texto)` la toma como medianoche UTC, que en Bolivia (UTC-4) es
 * todavía el día anterior.
 */
export const fechaDeDia = (valor: string | Date): Date => {
  if (valor instanceof Date) return new Date(valor);
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor || "");
  if (!partes) return new Date(valor);
  return new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));
};
