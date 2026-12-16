"use client";

import { useState } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { PersonTag } from "@/components/household/person-tag";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/form";
import { ProgressBar } from "@/components/ui/progress";
import type { Contribution, Goal } from "@/lib/data/queries";
import { formatDay, formatFullDate } from "@/lib/dates";
import { formatCOP } from "@/lib/format";
import type { GoalProgress } from "@/lib/goals";
import { dotClass } from "@/lib/members";
import { createClient } from "@/lib/supabase/client";

export function GoalCard({
  goal,
  progress,
  recent,
  onEdit,
  onContribute,
  onChanged,
}: {
  goal: Goal;
  progress: GoalProgress;
  /** Últimos aportes (máx. 4). */
  recent: Contribution[];
  onEdit: () => void;
  onContribute: () => void;
  onChanged: () => void;
}) {
  const { members } = useHousehold();
  const done = progress.status === "cumplida";

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-2xl">
            {goal.emoji}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">{goal.name}</h2>
            {goal.target_date ? (
              <p className="text-sm text-muted">Para el {formatFullDate(goal.target_date)}</p>
            ) : null}
          </div>
        </div>
        <Button type="button" variant="ghost" className="h-9 px-3" onClick={onEdit}>
          Editar
        </Button>
      </div>

      <div>
        <div className="mb-1.5 flex items-end justify-between gap-2">
          <p>
            <span className="tabular text-2xl font-semibold">{formatCOP(progress.saved)}</span>
            <span className="tabular text-sm text-muted"> de {formatCOP(goal.target)}</span>
          </p>
          <span className="tabular text-sm font-semibold">{progress.percent} %</span>
        </div>
        <ProgressBar percent={progress.percent} label={`Progreso de ${goal.name}`} colorClass={done ? "bg-positive" : "bg-accent"} />
      </div>

      {done ? (
        <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm font-semibold text-positive">¡Meta cumplida! 🎉</p>
      ) : progress.status === "vencida" ? (
        <p className="rounded-xl bg-danger-bg px-3 py-2 text-sm">
          <span className="font-semibold text-negative">Fecha vencida</span>
          <span className="text-muted"> · faltan {formatCOP(progress.remaining)}</span>
        </p>
      ) : progress.monthlyNeeded !== null ? (
        <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm">
          Ahorren <span className="tabular font-semibold">{formatCOP(progress.monthlyNeeded)}</span> al mes
          <span className="text-muted">
            {" "}
            durante {progress.monthsLeft} {progress.monthsLeft === 1 ? "mes" : "meses"} para llegar a tiempo
          </span>
        </p>
      ) : null}

      <ul className="grid grid-cols-2 gap-2 text-sm">
        {members.map((m) => (
          <li key={m.user_id} className="rounded-xl border border-border px-3 py-2">
            <span className="flex items-center gap-1.5 text-muted">
              <span aria-hidden className={`size-2 rounded-full ${dotClass[m.color]}`} />
              <span className="truncate">{m.display_name}</span>
            </span>
            <span className="tabular font-semibold">{formatCOP(progress.byPerson.get(m.user_id) ?? 0)}</span>
          </li>
        ))}
      </ul>

      <Button type="button" variant="secondary" onClick={onContribute}>
        + Aporte
      </Button>

      {recent.length > 0 ? (
        <div>
          <p className="mb-1 text-sm font-medium">Últimos aportes</p>
          <ul className="flex flex-col divide-y divide-border">
            {recent.map((c) => (
              <ContributionItem key={c.id} contribution={c} onDeleted={onChanged} />
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted">Aún no hay aportes.</p>
      )}
    </Card>
  );
}

function ContributionItem({ contribution: c, onDeleted }: { contribution: Contribution; onDeleted: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(false);

  return (
    <li className="flex items-center gap-2 py-2 text-sm">
      <span className="text-muted">{formatDay(c.date)}</span>
      <PersonTag userId={c.made_by} className="min-w-0 flex-1 truncate" />
      <span className="tabular font-medium">{formatCOP(c.amount)}</span>
      <button
        type="button"
        disabled={deleting}
        onClick={async () => {
          if (!confirm) return setConfirm(true);
          setDeleting(true);
          setError(false);
          const { error } = await createClient().from("goal_contributions").delete().eq("id", c.id);
          setDeleting(false);
          if (error) {
            setError(true);
            setConfirm(false);
            return;
          }
          onDeleted();
        }}
        onBlur={() => setConfirm(false)}
        aria-label={confirm ? "Confirmar borrar aporte" : "Borrar aporte"}
        className={`rounded-lg px-2 py-1 text-xs font-medium transition ${
          confirm ? "bg-danger-bg text-negative" : error ? "text-negative" : "text-muted hover:bg-surface-2"
        }`}
      >
        {deleting ? "…" : confirm ? "¿Borrar?" : error ? "Reintentar" : "Borrar"}
      </button>
    </li>
  );
}
