"use client";

import { useMemo } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { summarizeCard } from "@/lib/cards";
import { useCardTransactions, useCards } from "@/lib/data/queries";
import { shiftYearMonth, yearMonthOf } from "@/lib/dates";

/** Tarjetas del hogar con su ciclo actual, extractos por pagar y pagados. */
export function useCardSummaries() {
  const { today } = useHousehold();
  const since = `${shiftYearMonth(yearMonthOf(today), -13)}-01`;
  const cards = useCards();
  const transactions = useCardTransactions(since);

  const summaries = useMemo(() => {
    if (!cards.data || !transactions.data) return undefined;
    const txs = transactions.data;
    return cards.data.map((card) => ({ card, ...summarizeCard(card, txs, today) }));
  }, [cards.data, transactions.data, today]);

  return {
    cards: cards.data ?? [],
    summaries,
    loading: cards.loading || transactions.loading,
    error: cards.error ?? transactions.error,
    reload: async () => {
      await Promise.all([cards.reload(), transactions.reload()]);
    },
  };
}

export type CardWithSummary = NonNullable<ReturnType<typeof useCardSummaries>["summaries"]>[number];
