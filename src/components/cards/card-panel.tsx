"use client";

import { PersonTag } from "@/components/household/person-tag";
import { TransactionRow } from "@/components/transactions/transaction-row";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/form";
import { ProgressBar } from "@/components/ui/progress";
import { usageLevel } from "@/lib/cards";
import type { Transaction } from "@/lib/data/queries";
import { formatDay } from "@/lib/dates";
import { formatCOP } from "@/lib/format";
import { DueStatementRow } from "./due-statement";
import type { CardWithSummary } from "./use-card-summaries";

const usageColors = { bajo: "bg-positive", medio: "bg-warning", alto: "bg-negative" } as const;

function daysToCutLabel(days: number) {
  if (days === 0) return "Corta hoy";
  if (days === 1) return "Corta mañana";
  return `Corta en ${days} días`;
}

export function CardPanel({
  data,
  onEdit,
  onNewPurchase,
  onEditPurchase,
  onChanged,
}: {
  data: CardWithSummary;
  onEdit: () => void;
  onNewPurchase: () => void;
  onEditPurchase: (tx: Transaction) => void;
  onChanged: () => void;
}) {
  const { card, current, due, paid, used, daysToCut } = data;
  const usage = usageLevel(used, card.credit_limit);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold">💳 {card.name}</h2>
          <p className="text-sm text-muted">
            <PersonTag userId={card.holder} /> · corte {card.cut_day} · pago {card.pay_day}
          </p>
        </div>
        <Button type="button" variant="ghost" className="h-9 px-3" onClick={onEdit}>
          Editar
        </Button>
      </div>

      <div>
        <p className="text-sm text-muted">Ciclo actual</p>
        <p className="tabular text-3xl font-semibold tracking-tight">{formatCOP(current.total)}</p>
        <p className="mt-1 text-sm text-muted">
          {daysToCutLabel(daysToCut)} ({formatDay(current.cut)}) · se paga el {formatDay(current.pay)}
        </p>
      </div>

      {usage ? (
        <div>
          <div className="mb-1 flex justify-between text-xs text-muted">
            <span>
              Cupo usado <span className="tabular">{formatCOP(used)}</span> de{" "}
              <span className="tabular">{formatCOP(card.credit_limit ?? 0)}</span>
            </span>
            <span className="tabular font-semibold">{usage.percent} %</span>
          </div>
          <ProgressBar percent={usage.percent} label="Uso del cupo" colorClass={usageColors[usage.level]} />
        </div>
      ) : null}

      {due.length > 0 ? (
        <div>
          <p className="mb-2 text-sm font-medium">Por pagar</p>
          <ul className="flex flex-col gap-2">
            {due.map((s) => (
              <DueStatementRow key={s.cut} card={card} statement={s} showCardName={false} onPaid={onChanged} />
            ))}
          </ul>
        </div>
      ) : null}

      <Button type="button" variant="secondary" onClick={onNewPurchase}>
        + Compra con esta tarjeta
      </Button>

      <div>
        <p className="mb-1 text-sm font-medium">
          Compras del ciclo <span className="font-normal text-muted">({formatDay(current.start)} – {formatDay(current.cut)})</span>
        </p>
        {current.purchases.length > 0 ? (
          <ul className="-mx-2 flex flex-col">
            {current.purchases.map((tx) => (
              <TransactionRow key={tx.id} transaction={tx} onClick={() => onEditPurchase(tx)} />
            ))}
          </ul>
        ) : (
          <p className="py-3 text-sm text-muted">Sin compras en este ciclo.</p>
        )}
      </div>

      {paid.length > 0 ? (
        <div>
          <p className="mb-1 text-sm font-medium">Últimos extractos pagados</p>
          <ul className="flex flex-col divide-y divide-border text-sm">
            {paid.slice(0, 3).map((s) => (
              <li key={s.cut} className="flex justify-between py-2">
                <span className="text-muted">Corte {formatDay(s.cut)} ✓</span>
                <span className="tabular">{formatCOP(s.total)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
