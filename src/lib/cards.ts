/**
 * Lógica de extractos de tarjetas de crédito. Funciones puras sobre fechas
 * "YYYY-MM-DD" (ver dates.ts); "hoy" siempre llega como parámetro.
 *
 * Reglas:
 * - Una compra pertenece al extracto cuyo corte es la primera fecha de corte
 *   mayor o igual a la fecha de la compra.
 * - El corte de cada mes se limita al último día del mes (31 en febrero → 28/29).
 * - Pago: si pay_day <= cut_day se paga el mes siguiente al corte; si no, el
 *   mismo mes. También se limita al último día del mes.
 * - Extracto abierto: corte >= hoy. Cerrado: corte < hoy.
 * - Por pagar: cerrado, no está en paid_cuts y su total > 0.
 */

import { addDays, clampedDate, daysBetween, parseISODate, shiftMonth, type ISODate } from "./dates";

export type CardRules = {
  cut_day: number;
  pay_day: number;
};

export type CardLike = CardRules & {
  id: string;
  paid_cuts: ISODate[];
};

export type CardPurchase = {
  id: string;
  kind: "gasto" | "ingreso";
  amount: number;
  date: ISODate;
  card_id: string | null;
};

export type Statement<T extends CardPurchase = CardPurchase> = {
  cardId: string;
  /** Fecha de corte. */
  cut: ISODate;
  /** Fecha límite de pago. */
  pay: ISODate;
  /** Primer día del periodo (día siguiente al corte anterior). */
  start: ISODate;
  total: number;
  purchases: T[];
  isOpen: boolean;
  isPaid: boolean;
  isDue: boolean;
};

/** Fecha de corte de un mes concreto. */
export function cutDateIn(year: number, month: number, cutDay: number): ISODate {
  return clampedDate(year, month, cutDay);
}

/** Corte del extracto al que pertenece una compra hecha en `date`. */
export function statementCutFor(date: ISODate, cutDay: number): ISODate {
  const { year, month } = parseISODate(date);
  const cutThisMonth = cutDateIn(year, month, cutDay);
  if (date <= cutThisMonth) return cutThisMonth;
  const next = shiftMonth(year, month, 1);
  return cutDateIn(next.year, next.month, cutDay);
}

/** Corte inmediatamente anterior a `cut`. */
export function previousCut(cut: ISODate, cutDay: number): ISODate {
  const { year, month } = parseISODate(cut);
  const prev = shiftMonth(year, month, -1);
  return cutDateIn(prev.year, prev.month, cutDay);
}

/** Primer día del periodo que cierra en `cut` (día siguiente al corte anterior). */
export function periodStart(cut: ISODate, cutDay: number): ISODate {
  return addDays(previousCut(cut, cutDay), 1);
}

/** Fecha de pago del extracto que corta en `cut`. */
export function payDateFor(cut: ISODate, rules: CardRules): ISODate {
  const { year, month } = parseISODate(cut);
  const target = rules.pay_day <= rules.cut_day ? shiftMonth(year, month, 1) : { year, month };
  return clampedDate(target.year, target.month, rules.pay_day);
}

/** Corte del ciclo en curso (el extracto abierto hoy). */
export function currentCut(today: ISODate, cutDay: number): ISODate {
  return statementCutFor(today, cutDay);
}

/** Crea un extracto (vacío o con compras) para un corte. */
function makeStatement<T extends CardPurchase>(
  card: CardLike,
  cut: ISODate,
  purchases: T[],
  today: ISODate,
): Statement<T> {
  const total = purchases.reduce((sum, p) => sum + p.amount, 0);
  const isOpen = cut >= today;
  const isPaid = card.paid_cuts.includes(cut);
  return {
    cardId: card.id,
    cut,
    pay: payDateFor(cut, card),
    start: periodStart(cut, card.cut_day),
    total,
    purchases,
    isOpen,
    isPaid,
    isDue: !isOpen && !isPaid && total > 0,
  };
}

/**
 * Agrupa las compras de una tarjeta en extractos, del corte más reciente al
 * más antiguo. Siempre incluye el ciclo en curso aunque esté vacío.
 * Solo cuentan los gastos de esa tarjeta.
 */
export function buildStatements<T extends CardPurchase>(
  card: CardLike,
  transactions: readonly T[],
  today: ISODate,
): Statement<T>[] {
  const byCut = new Map<ISODate, T[]>();
  byCut.set(currentCut(today, card.cut_day), []);

  for (const tx of transactions) {
    if (tx.card_id !== card.id || tx.kind !== "gasto") continue;
    const cut = statementCutFor(tx.date, card.cut_day);
    const list = byCut.get(cut);
    if (list) list.push(tx);
    else byCut.set(cut, [tx]);
  }

  return [...byCut.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([cut, purchases]) =>
      makeStatement(
        card,
        cut,
        [...purchases].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
        today,
      ),
    );
}

export type CardSummary<T extends CardPurchase = CardPurchase> = {
  /** Extracto abierto (ciclo en curso). */
  current: Statement<T>;
  /** Extractos cerrados, sin pagar y con total > 0 (más antiguo primero). */
  due: Statement<T>[];
  /** Extractos cerrados ya pagados (más reciente primero). */
  paid: Statement<T>[];
  /** Ciclo en curso + extractos por pagar: lo que ocupa el cupo. */
  used: number;
  daysToCut: number;
};

export function summarizeCard<T extends CardPurchase>(
  card: CardLike,
  transactions: readonly T[],
  today: ISODate,
): CardSummary<T> {
  const statements = buildStatements(card, transactions, today);
  const currentCutDate = currentCut(today, card.cut_day);
  // Las compras con fecha futura caen en extractos posteriores al ciclo en curso;
  // se suman al cupo usado pero no son el ciclo actual.
  const current = statements.find((s) => s.cut === currentCutDate)!;
  const future = statements.filter((s) => s.cut > currentCutDate);
  const due = statements.filter((s) => s.isDue).reverse();
  const paid = statements.filter((s) => !s.isOpen && s.isPaid && s.total > 0);
  const used =
    current.total +
    future.reduce((sum, s) => sum + s.total, 0) +
    due.reduce((sum, s) => sum + s.total, 0);

  return { current, due, paid, used, daysToCut: daysBetween(today, current.cut) };
}

export type DueLevel = "vencido" | "pronto" | "normal";

/** Días que faltan para el pago y nivel de alerta (≤ 5 días: pronto; < 0: vencido). */
export function dueStatus(pay: ISODate, today: ISODate): { daysLeft: number; level: DueLevel } {
  const daysLeft = daysBetween(today, pay);
  const level: DueLevel = daysLeft < 0 ? "vencido" : daysLeft <= 5 ? "pronto" : "normal";
  return { daysLeft, level };
}

/** Porcentaje de uso del cupo y su nivel (> 50 %: amarillo; > 80 %: rojo). */
export function usageLevel(used: number, limit: number | null) {
  if (!limit || limit <= 0) return null;
  const ratio = used / limit;
  return {
    ratio,
    percent: Math.round(ratio * 100),
    level: (ratio > 0.8 ? "alto" : ratio > 0.5 ? "medio" : "bajo") as "alto" | "medio" | "bajo",
  };
}
