/**
 * Fechas de solo día como texto "YYYY-MM-DD" (igual que el tipo `date` de Postgres).
 * Toda la aritmética es de calendario (con Date.UTC), así que no depende de la zona
 * horaria del dispositivo. "Hoy" se calcula en America/Bogota.
 * Nunca usamos toISOString() para fechas de solo día.
 */

export type ISODate = string;
/** Mes como "YYYY-MM". */
export type YearMonth = string;

export const TIME_ZONE = "America/Bogota";

const bogotaDayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Fecha de hoy en Bogotá, "YYYY-MM-DD". */
export function todayInBogota(now: Date = new Date()): ISODate {
  return bogotaDayFormatter.format(now);
}

const pad = (n: number, len = 2) => String(n).padStart(len, "0");

export function toISODate(year: number, month: number, day: number): ISODate {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

export function parseISODate(date: ISODate): { year: number; month: number; day: number } {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month, day };
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { year, month, day } = parseISODate(value);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/** Días del mes (month de 1 a 12). */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Día `day` del mes, limitado al último día (31 en febrero → 28 o 29). */
export function clampedDate(year: number, month: number, day: number): ISODate {
  return toISODate(year, month, Math.min(day, daysInMonth(year, month)));
}

/** Suma meses a un (año, mes) y devuelve el nuevo par normalizado. */
export function shiftMonth(year: number, month: number, delta: number) {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** Días de `from` a `to` (positivo si `to` es posterior). */
export function daysBetween(from: ISODate, to: ISODate): number {
  const a = parseISODate(from);
  const b = parseISODate(to);
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000,
  );
}

/** Suma (o resta) días a una fecha. */
export function addDays(date: ISODate, days: number): ISODate {
  const { year, month, day } = parseISODate(date);
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return toISODate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

// ---------------------------------------------------------------- meses

export function yearMonthOf(date: ISODate): YearMonth {
  return date.slice(0, 7);
}

export function shiftYearMonth(ym: YearMonth, delta: number): YearMonth {
  const [y, m] = ym.split("-").map(Number);
  const next = shiftMonth(y, m, delta);
  return `${pad(next.year, 4)}-${pad(next.month)}`;
}

/** Primer y último día del mes, para filtrar con gte/lte. */
export function monthRange(ym: YearMonth): { start: ISODate; end: ISODate } {
  const [y, m] = ym.split("-").map(Number);
  return { start: toISODate(y, m, 1), end: toISODate(y, m, daysInMonth(y, m)) };
}

// ---------------------------------------------------------------- formato

const utcDate = (date: ISODate) => {
  const { year, month, day } = parseISODate(date);
  return new Date(Date.UTC(year, month - 1, day));
};

const shortDayFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
const longDayFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
});
const monthYearFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});

/** "15 dic." */
export function formatDay(date: ISODate): string {
  return shortDayFormatter.format(utcDate(date));
}

/** "mar., 15 dic." */
export function formatWeekday(date: ISODate): string {
  return longDayFormatter.format(utcDate(date));
}

/** "Diciembre de 2026" */
export function formatYearMonth(ym: YearMonth): string {
  const text = monthYearFormatter.format(utcDate(`${ym}-01`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const fullDateFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** "15 de junio de 2027" */
export function formatFullDate(date: ISODate): string {
  return fullDateFormatter.format(utcDate(date));
}
