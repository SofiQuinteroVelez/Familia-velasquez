"use client";

import { PersonTag } from "@/components/household/person-tag";
import { CATEGORY_EMOJI, isCategory } from "@/lib/categories";
import type { CardRow, Transaction } from "@/lib/data/queries";
import { formatDay } from "@/lib/dates";
import { formatCOP } from "@/lib/format";

export function TransactionRow({
  transaction: tx,
  card,
  onClick,
}: {
  transaction: Transaction;
  card?: CardRow;
  onClick?: () => void;
}) {
  const isIncome = tx.kind === "ingreso";
  const title = tx.note || tx.category || (isIncome ? "Ingreso" : "Gasto");
  const emoji = isIncome ? "💰" : isCategory(tx.category) ? CATEGORY_EMOJI[tx.category] : "📦";

  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center gap-3 rounded-2xl px-2 py-3 text-left transition hover:bg-surface-2"
      >
        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-lg">
          {emoji}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{title}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
            <span>{formatDay(tx.date)}</span>
            <PersonTag userId={tx.made_by} />
            {tx.note && tx.category ? <span>{tx.category}</span> : null}
            {card ? <span>💳 {card.name}</span> : null}
          </span>
        </span>
        <span className={`tabular shrink-0 font-semibold ${isIncome ? "text-positive" : ""}`}>
          {isIncome ? "+" : "−"}
          {formatCOP(tx.amount)}
        </span>
      </button>
    </li>
  );
}
