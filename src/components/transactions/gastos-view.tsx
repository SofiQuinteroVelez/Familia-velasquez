"use client";

import { useMemo, useState } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { useFabAction } from "@/components/nav/fab";
import { Card, EmptyState, PageHeader } from "@/components/ui/card";
import { MonthSelector } from "@/components/ui/month-selector";
import { ListSkeleton } from "@/components/ui/skeleton";
import { useCards, useMonthTransactions } from "@/lib/data/queries";
import { yearMonthOf } from "@/lib/dates";
import { formatCOP } from "@/lib/format";
import { monthTotals } from "@/lib/summary";
import { TransactionRow } from "./transaction-row";
import { useTransactionModal } from "./transaction-modal";

export function GastosView() {
  const { today } = useHousehold();
  const [month, setMonth] = useState(() => yearMonthOf(today));
  const transactions = useMonthTransactions(month);
  const cards = useCards();
  const cardList = useMemo(() => cards.data ?? [], [cards.data]);
  const cardById = useMemo(() => new Map(cardList.map((c) => [c.id, c])), [cardList]);

  const { open, modal } = useTransactionModal({ cards: cardList, onSaved: transactions.reload });
  useFabAction("+ Movimiento", () => open({ mode: "new" }));

  const totals = useMemo(() => monthTotals(transactions.data ?? []), [transactions.data]);

  return (
    <>
      <PageHeader
        title="Gastos"
        subtitle="Todos los movimientos del mes."
        actions={<MonthSelector value={month} onChange={setMonth} />}
      />

      {transactions.data && transactions.data.length > 0 ? (
        <p className="mb-2 flex justify-between gap-6 px-2 text-sm text-muted lg:mb-4 lg:justify-start lg:px-0">
          <span>
            Gastos <span className="tabular font-medium text-foreground">{formatCOP(totals.gastos)}</span>
          </span>
          <span>
            Ingresos <span className="tabular font-medium text-positive">{formatCOP(totals.ingresos)}</span>
          </span>
          <span className="hidden lg:inline">
            {transactions.data.length} {transactions.data.length === 1 ? "movimiento" : "movimientos"}
          </span>
        </p>
      ) : null}

      {transactions.error ? (
        <EmptyState title="No pudimos cargar los movimientos" hint={transactions.error} />
      ) : transactions.loading ? (
        <ListSkeleton />
      ) : transactions.data && transactions.data.length > 0 ? (
        <Card className="-mx-2 border-transparent bg-transparent p-0 lg:mx-0 lg:border-border lg:bg-surface lg:p-3">
          <ul className="flex flex-col lg:divide-y lg:divide-border">
            {transactions.data.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                card={tx.card_id ? cardById.get(tx.card_id) : undefined}
                onClick={() => open({ mode: "edit", transaction: tx })}
              />
            ))}
          </ul>
        </Card>
      ) : (
        <EmptyState title="Sin movimientos este mes" hint="Toca «+ Movimiento» para registrar el primero." />
      )}

      {modal}
    </>
  );
}
