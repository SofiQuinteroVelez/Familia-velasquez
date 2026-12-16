"use client";

import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { todayInBogota } from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";
import { withColors, type HouseholdData, type Member } from "@/lib/members";

type HouseholdContextValue = {
  userId: string;
  /** Hoy en Bogotá, "YYYY-MM-DD". */
  today: string;
  household: HouseholdData["household"];
  members: Member[];
  memberById: Map<string, Member>;
  /** Vuelve a leer hogar y miembros (p. ej. tras renombrar a alguien). */
  refresh: () => Promise<void>;
};

const HouseholdContext = createContext<HouseholdContextValue | null>(null);

export function HouseholdProvider({
  initial,
  children,
}: {
  initial: HouseholdData;
  children: ReactNode;
}) {
  const [data, setData] = useState(initial);

  const refresh = useCallback(async () => {
    const supabase = createClient();
    const [{ data: household }, { data: members }] = await Promise.all([
      supabase.from("households").select("id, name, invite_code").maybeSingle(),
      supabase.from("members").select("user_id, display_name, created_at, color"),
    ]);
    if (household && members) {
      setData((prev) => ({ ...prev, household, members }));
    }
  }, []);

  // Si la otra persona se une o cambia un nombre, se refleja al instante.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`members:${initial.household.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "members",
          filter: `household_id=eq.${initial.household.id}`,
        },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "members",
          filter: `household_id=eq.${initial.household.id}`,
        },
        () => void refresh(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [initial.household.id, refresh]);

  // Si la app queda abierta y se retoma otro día, "hoy" se actualiza.
  useEffect(() => {
    const sync = () => {
      if (document.visibilityState !== "visible") return;
      const today = todayInBogota();
      startTransition(() => setData((prev) => (prev.today === today ? prev : { ...prev, today })));
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  const value = useMemo(() => {
    const members = withColors(data.members);
    return {
      userId: data.userId,
      today: data.today,
      household: data.household,
      members,
      memberById: new Map(members.map((m) => [m.user_id, m])),
      refresh,
    };
  }, [data, refresh]);

  return <HouseholdContext value={value}>{children}</HouseholdContext>;
}

export function useHousehold() {
  const ctx = useContext(HouseholdContext);
  if (!ctx) throw new Error("useHousehold debe usarse dentro de <HouseholdProvider>");
  return ctx;
}
