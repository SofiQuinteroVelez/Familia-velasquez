"use client";

import { monthRange, type ISODate, type YearMonth } from "@/lib/dates";
import type { Tables } from "@/types/database";
import { unwrap, useRealtimeQuery } from "./use-realtime-query";

export type Transaction = Tables<"transactions">;
export type CardRow = Tables<"cards">;

/** Movimientos de un mes, del más reciente al más antiguo. */
export function useMonthTransactions(month: YearMonth) {
  return useRealtimeQuery(`tx:${month}`, ["transactions"], async (supabase) => {
    const { start, end } = monthRange(month);
    return unwrap(
      await supabase
        .from("transactions")
        .select("*")
        .gte("date", start)
        .lte("date", end)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false }),
    );
  });
}

/** Tarjetas del hogar, por nombre. */
export function useCards() {
  return useRealtimeQuery("cards", ["cards"], async (supabase) =>
    unwrap(await supabase.from("cards").select("*").order("name")),
  );
}

/**
 * Compras con tarjeta desde `since` (incluido). Con ~13 meses alcanza para
 * el ciclo actual, los extractos por pagar y el historial de pagados.
 */
export function useCardTransactions(since: ISODate) {
  return useRealtimeQuery(`card-tx:${since}`, ["transactions"], async (supabase) =>
    unwrap(
      await supabase
        .from("transactions")
        .select("*")
        .not("card_id", "is", null)
        .eq("kind", "gasto")
        .gte("date", since)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false }),
    ),
  );
}

export type Goal = Tables<"goals">;
export type Contribution = Tables<"goal_contributions">;

/** Metas con todos sus aportes (del más reciente al más antiguo). */
export function useGoals() {
  return useRealtimeQuery("goals", ["goals", "goal_contributions"], async (supabase) => {
    const [goals, contributions] = await Promise.all([
      supabase.from("goals").select("*").order("created_at"),
      supabase
        .from("goal_contributions")
        .select("*")
        .order("date", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);
    return { goals: unwrap(goals), contributions: unwrap(contributions) };
  });
}
