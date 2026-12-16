export type CategoryTotal = { category: string; total: number };

/** Agrupa los gastos por categoría y los ordena de mayor a menor. */
export function totalsByCategory(
  transactions: readonly { kind: string; category: string | null; amount: number }[],
): CategoryTotal[] {
  const totals = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.kind !== "gasto") continue;
    const key = tx.category ?? "Otros";
    totals.set(key, (totals.get(key) ?? 0) + tx.amount);
  }
  return [...totals.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category, "es"));
}

/** Ingresos, gastos y lo que queda de una lista de movimientos. */
export function monthTotals(transactions: readonly { kind: string; amount: number }[]) {
  let ingresos = 0;
  let gastos = 0;
  for (const tx of transactions) {
    if (tx.kind === "ingreso") ingresos += tx.amount;
    else gastos += tx.amount;
  }
  return { ingresos, gastos, queda: ingresos - gastos };
}
