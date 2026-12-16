"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { DueStatementRow } from "@/components/cards/due-statement";
import { useCardSummaries } from "@/components/cards/use-card-summaries";
import { useHousehold } from "@/components/household/household-provider";
import { useFabAction } from "@/components/nav/fab";
import { useTransactionModal } from "@/components/transactions/transaction-modal";
import { Card, PageHeader } from "@/components/ui/card";
import { MonthSelector } from "@/components/ui/month-selector";
import { ProgressBar } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useGoals, useMonthTransactions } from "@/lib/data/queries";
import { formatDay, yearMonthOf } from "@/lib/dates";
import { formatCOP } from "@/lib/format";
import { goalProgress } from "@/lib/goals";
import { monthTotals, totalsByCategory } from "@/lib/summary";
import { CategoryBars } from "./category-bars";

export function SummaryView() {
  const { today } = useHousehold();
  const [month, setMonth] = useState(() => yearMonthOf(today));
  const transactions = useMonthTransactions(month);
  const cardData = useCardSummaries();
  const goals = useGoals();

  const { open, modal } = useTransactionModal({
    cards: cardData.cards,
    onSaved: () => {
      void transactions.reload();
      void cardData.reload();
    },
  });
  useFabAction("+ Movimiento", () => open({ mode: "new" }));

  const kpis = useMemo(
    () => (transactions.data ? monthTotals(transactions.data) : undefined),
    [transactions.data],
  );

  const categories = useMemo(
    () => (transactions.data ? totalsByCategory(transactions.data) : undefined),
    [transactions.data],
  );

  const dueList = useMemo(
    () =>
      cardData.summaries
        ?.flatMap((s) => s.due.map((statement) => ({ card: s.card, statement })))
        .sort((a, b) => a.statement.pay.localeCompare(b.statement.pay)),
    [cardData.summaries],
  );
  const activeCycles = cardData.summaries?.filter((s) => s.current.total > 0);

  const goalItems = useMemo(
    () =>
      goals.data?.goals.map((goal) => ({
        goal,
        progress: goalProgress(goal, goals.data!.contributions, today),
      })),
    [goals.data, today],
  );

  return (
    <>
      <PageHeader
        title="Resumen"
        subtitle="Cómo va el mes en casa."
        hideTitleOnMobile
        actions={<MonthSelector value={month} onChange={setMonth} />}
      />

      <div className="flex flex-col gap-4 lg:gap-6">
        {/* KPIs */}
        {transactions.error ? (
          <Card>
            <p className="text-sm text-negative">No pudimos cargar los movimientos: {transactions.error}</p>
          </Card>
        ) : !kpis ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-6">
            <Skeleton className="h-20 lg:h-28" />
            <Skeleton className="h-20 lg:h-28" />
            <Skeleton className="col-span-2 h-24 lg:col-span-1 lg:h-28" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-6">
            <Kpi label="Ingresos" value={formatCOP(kpis.ingresos)} />
            <Kpi label="Gastos" value={formatCOP(kpis.gastos)} />
            <div className="col-span-2 rounded-2xl border border-border bg-surface p-4 lg:col-span-1 lg:p-6">
              <p className="text-sm text-muted">Queda</p>
              <p
                className={`tabular text-3xl font-semibold tracking-tight lg:mt-1 ${
                  kpis.queda > 0 ? "text-positive" : kpis.queda < 0 ? "text-negative" : ""
                }`}
              >
                {kpis.queda < 0 ? "−" : ""}
                {formatCOP(Math.abs(kpis.queda))}
              </p>
            </div>
          </div>
        )}

        {/* En escritorio: tarjetas y metas a la izquierda, categorías a la derecha.
            En el teléfono se conserva el orden: tarjetas, categorías, metas. */}
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
          {/* Tarjetas por pagar */}
          <Section title="Tarjetas por pagar" href="/tarjetas" linkLabel="Ver tarjetas" className="lg:col-start-1 lg:row-start-1">
            {cardData.error ? (
              <p className="text-sm text-negative">No pudimos cargar las tarjetas.</p>
            ) : cardData.loading || !dueList || !activeCycles ? (
              <Skeleton className="h-16" />
            ) : cardData.cards.length === 0 ? (
              <p className="text-sm text-muted">Aún no tienen tarjetas registradas.</p>
            ) : (
              <>
                {dueList.length > 0 ? (
                  <ul className="flex flex-col gap-2">
                    {dueList.map(({ card, statement }) => (
                      <DueStatementRow
                        key={`${card.id}:${statement.cut}`}
                        card={card}
                        statement={statement}
                        onPaid={() => void cardData.reload()}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">Todo al día ✓ No hay extractos pendientes.</p>
                )}

                {activeCycles.length > 0 ? (
                  <div className="mt-4">
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Ciclo actual</p>
                    <ul className="flex flex-col divide-y divide-border">
                      {activeCycles.map(({ card, current }) => (
                        <li key={card.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                          <span className="min-w-0">
                            <span className="block truncate font-medium">💳 {card.name}</span>
                            <span className="text-xs text-muted">
                              Corta el {formatDay(current.cut)} · se paga el {formatDay(current.pay)}
                            </span>
                          </span>
                          <span className="tabular shrink-0 font-semibold">{formatCOP(current.total)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            )}
          </Section>

          {/* Gasto por categoría */}
          <Section title="Gasto por categoría" href="/gastos" linkLabel="Ver gastos" className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {transactions.error ? (
              <p className="text-sm text-negative">No pudimos cargar los gastos.</p>
            ) : !categories ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-8" />
                <Skeleton className="h-8" />
                <Skeleton className="h-8" />
              </div>
            ) : categories.length === 0 ? (
              <p className="text-sm text-muted">Sin gastos registrados este mes.</p>
            ) : (
              <CategoryBars data={categories} />
            )}
          </Section>

          {/* Metas */}
          <Section title="Metas de ahorro" href="/metas" linkLabel="Ver metas" className="lg:col-start-1 lg:row-start-2">
            {goals.error ? (
              <p className="text-sm text-negative">No pudimos cargar las metas.</p>
            ) : !goalItems ? (
              <Skeleton className="h-12" />
            ) : goalItems.length === 0 ? (
              <p className="text-sm text-muted">Aún no tienen metas. Crea una en la pestaña Metas.</p>
            ) : (
              <ul className="flex flex-col gap-4">
                {goalItems.map(({ goal, progress }) => (
                  <li key={goal.id}>
                    <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate font-medium">
                        <span aria-hidden>{goal.emoji} </span>
                        {goal.name}
                      </span>
                      <span className="tabular shrink-0 font-semibold">
                        {progress.status === "cumplida" ? "🎉 " : ""}
                        {progress.percent} %
                      </span>
                    </div>
                    <ProgressBar
                      percent={progress.percent}
                      label={`Progreso de ${goal.name}`}
                      colorClass={progress.status === "cumplida" ? "bg-positive" : "bg-accent"}
                    />
                    <p className="tabular mt-1 text-xs text-muted">
                      {formatCOP(progress.saved)} de {formatCOP(goal.target)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>

      {modal}
    </>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4 lg:p-6">
      <p className="text-sm text-muted">{label}</p>
      <p className="tabular mt-0.5 truncate text-xl font-semibold lg:mt-1 lg:text-3xl lg:tracking-tight">{value}</p>
    </div>
  );
}

function Section({
  title,
  href,
  linkLabel,
  className = "",
  children,
}: {
  title: string;
  href: string;
  linkLabel: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={className}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        <Link href={href} className="text-sm text-muted hover:text-foreground">
          {linkLabel} ›
        </Link>
      </div>
      {children}
    </Card>
  );
}
