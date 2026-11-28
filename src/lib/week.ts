const DAY = 24 * 60 * 60 * 1000;

/** Lunes a las 00:00 (hora local) de la semana de `date`, desplazado `offset` semanas. */
export function startOfWeek(date: Date, offset = 0): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const weekday = (d.getDay() + 6) % 7; // lunes = 0
  d.setDate(d.getDate() - weekday + offset * 7);
  return d;
}

/** Los 7 días de la semana que empieza en `monday`. */
export function weekDays(monday: Date): Date[] {
  return Array.from(
    { length: 7 },
    (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i),
  );
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** "24 – 30 nov" o "29 dic – 4 ene". */
export function formatWeekRange(monday: Date): string {
  const sunday = new Date(monday.getTime() + 6 * DAY);
  const month = (d: Date) => d.toLocaleDateString("es", { month: "short" }).replace(".", "");
  return monday.getMonth() === sunday.getMonth()
    ? `${monday.getDate()} – ${sunday.getDate()} ${month(sunday)}`
    : `${monday.getDate()} ${month(monday)} – ${sunday.getDate()} ${month(sunday)}`;
}

/** "hace 2 d", "hace 5 h", "hace 10 min". */
export function formatAgo(ms: number): string {
  const min = Math.floor(ms / 60_000);
  if (min < 60) return `hace ${Math.max(1, min)} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.floor(h / 24)} d`;
}
