import { parseISODate, type ISODate } from "./dates";

export type GoalLike = { id: string; target: number; target_date: string | null };
export type ContributionLike = { goal_id: string; made_by: string; amount: number };

export type GoalProgress = {
  saved: number;
  remaining: number;
  /** 0–100, redondeado hacia abajo (no muestra 100 % hasta cumplirla). */
  percent: number;
  /** Aportado por cada persona (user_id → monto). */
  byPerson: Map<string, number>;
  status: "cumplida" | "vencida" | "en-curso";
  /** Meses que quedan hasta la fecha objetivo (mínimo 1), si tiene fecha. */
  monthsLeft: number | null;
  /** Cuánto hay que ahorrar al mes para llegar a tiempo, si tiene fecha y está en curso. */
  monthlyNeeded: number | null;
};

/**
 * Meses completos entre `from` y `to`. Del 15 dic al 15 feb son 2; del 15 dic
 * al 10 feb, 1.
 */
export function monthsBetween(from: ISODate, to: ISODate): number {
  const a = parseISODate(from);
  const b = parseISODate(to);
  return (b.year - a.year) * 12 + (b.month - a.month) - (b.day < a.day ? 1 : 0);
}

export function goalProgress(
  goal: GoalLike,
  contributions: readonly ContributionLike[],
  today: ISODate,
): GoalProgress {
  const byPerson = new Map<string, number>();
  let saved = 0;
  for (const c of contributions) {
    if (c.goal_id !== goal.id) continue;
    saved += c.amount;
    byPerson.set(c.made_by, (byPerson.get(c.made_by) ?? 0) + c.amount);
  }

  const remaining = Math.max(goal.target - saved, 0);
  const percent = saved >= goal.target ? 100 : Math.floor((saved / goal.target) * 100);

  let status: GoalProgress["status"] = "en-curso";
  if (saved >= goal.target) status = "cumplida";
  else if (goal.target_date && goal.target_date < today) status = "vencida";

  const monthsLeft = goal.target_date ? Math.max(1, monthsBetween(today, goal.target_date)) : null;
  const monthlyNeeded =
    status === "en-curso" && monthsLeft !== null ? Math.ceil(remaining / monthsLeft) : null;

  return { saved, remaining, percent, byPerson, status, monthsLeft, monthlyNeeded };
}
