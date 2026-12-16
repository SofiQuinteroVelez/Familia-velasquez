"use client";

import { useState } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { Button } from "@/components/ui/form";
import { dueStatus, type DueLevel, type Statement } from "@/lib/cards";
import type { CardRow } from "@/lib/data/queries";
import { formatDay } from "@/lib/dates";
import { formatCOP } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

/** Agrega la fecha de corte a paid_cuts de la tarjeta. */
export async function markStatementPaid(card: CardRow, cut: string) {
  const paid_cuts = [...new Set([...card.paid_cuts, cut])].sort();
  const { error } = await createClient().from("cards").update({ paid_cuts }).eq("id", card.id);
  if (error) throw new Error(error.message);
}

const badgeStyles: Record<DueLevel, string> = {
  vencido: "bg-danger-bg text-negative",
  pronto: "bg-warning-bg text-warning",
  normal: "bg-surface-2 text-muted",
};

export function daysLeftLabel(daysLeft: number) {
  if (daysLeft < 0) return daysLeft === -1 ? "Vencido hace 1 día" : `Vencido hace ${-daysLeft} días`;
  if (daysLeft === 0) return "Se paga hoy";
  if (daysLeft === 1) return "Falta 1 día";
  return `Faltan ${daysLeft} días`;
}

export function DueBadge({ pay }: { pay: string }) {
  const { today } = useHousehold();
  const { daysLeft, level } = dueStatus(pay, today);
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${badgeStyles[level]}`}>
      {daysLeftLabel(daysLeft)}
    </span>
  );
}

/** Extracto cortado sin pagar, con botón "Pagada ✓". */
export function DueStatementRow({
  card,
  statement,
  showCardName = true,
  onPaid,
}: {
  card: CardRow;
  statement: Statement;
  showCardName?: boolean;
  onPaid?: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  return (
    <li className="flex items-center gap-3 rounded-xl bg-surface-2/60 p-3">
      <div className="min-w-0 flex-1">
        {showCardName ? <p className="truncate font-medium">💳 {card.name}</p> : null}
        <p className="text-xs text-muted">
          Cortó el {formatDay(statement.cut)} · Pago {formatDay(statement.pay)}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <DueBadge pay={statement.pay} />
          <span className="tabular font-semibold">{formatCOP(statement.total)}</span>
        </div>
        {error ? <p className="mt-1 text-xs text-negative">No se pudo marcar. Inténtalo de nuevo.</p> : null}
      </div>
      <Button
        type="button"
        variant="secondary"
        loading={saving}
        className="h-9 shrink-0 px-3"
        onClick={async () => {
          setSaving(true);
          setError(false);
          try {
            await markStatementPaid(card, statement.cut);
            onPaid?.();
          } catch {
            setError(true);
          } finally {
            setSaving(false);
          }
        }}
      >
        Pagada ✓
      </Button>
    </li>
  );
}
