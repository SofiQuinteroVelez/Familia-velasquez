"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { useHousehold } from "@/components/household/household-provider";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

type RealtimeTable = "cards" | "transactions" | "goals" | "goal_contributions";
type Client = SupabaseClient<Database>;

let channelSeq = 0;

/**
 * Lee datos con el cliente de Supabase y los vuelve a leer cuando cambia
 * cualquiera de `tables` en el hogar (Realtime), así lo que registra una
 * persona aparece en el teléfono de la otra sin recargar.
 *
 * `key` identifica la consulta: si cambia (p. ej. otro mes), se vuelve a leer.
 */
export function useRealtimeQuery<T>(
  key: string,
  tables: readonly RealtimeTable[],
  fetcher: (supabase: Client) => Promise<T>,
) {
  const { household } = useHousehold();
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key });
  const fetcherRef = useRef(fetcher);
  const latestKey = useRef(key);

  useEffect(() => {
    fetcherRef.current = fetcher;
    latestKey.current = key;
  });

  const reload = useCallback(async () => {
    const requestKey = latestKey.current;
    try {
      const data = await fetcherRef.current(createClient());
      if (latestKey.current === requestKey) setState({ key: requestKey, data });
    } catch (e) {
      if (latestKey.current === requestKey) {
        setState((prev) => ({
          ...prev,
          key: requestKey,
          error: e instanceof Error ? e.message : "No se pudieron cargar los datos",
        }));
      }
    }
  }, []);

  const tablesKey = tables.join(",");

  useEffect(() => {
    void reload();

    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void reload(), 150);
    };

    let channel = supabase.channel(`q${++channelSeq}:${key}`);
    for (const table of tablesKey.split(",")) {
      channel = channel
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table, filter: `household_id=eq.${household.id}` },
          schedule,
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table, filter: `household_id=eq.${household.id}` },
          schedule,
        )
        // Realtime no admite filtros en DELETE (solo envía la llave primaria),
        // así que se escucha sin filtro y se vuelve a leer con RLS.
        .on("postgres_changes", { event: "DELETE", schema: "public", table }, schedule);
    }
    channel.subscribe();

    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [key, tablesKey, household.id, reload]);

  const isCurrent = state.key === key;
  return {
    data: isCurrent ? state.data : undefined,
    error: isCurrent ? state.error : undefined,
    loading: !isCurrent || (state.data === undefined && !state.error),
    reload,
  };
}

/** Lanza el error de una respuesta de Supabase para que el hook lo muestre. */
export function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}
