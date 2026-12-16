import "server-only";

import { io } from "next/cache";
import { todayInBogota } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { HouseholdData } from "@/lib/members";

export type HouseholdLookup =
  | { status: "anonymous" }
  | { status: "no-household"; userId: string }
  | { status: "ok"; data: HouseholdData };

/** Lee la sesión y el hogar de la persona autenticada (RLS limita todo a su hogar). */
export async function getHousehold(): Promise<HouseholdLookup> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return { status: "anonymous" };

  const [householdRes, membersRes] = await Promise.all([
    supabase.from("households").select("id, name, invite_code").maybeSingle(),
    supabase
      .from("members")
      .select("user_id, display_name, created_at, color")
      .order("created_at")
      .order("user_id"),
  ]);

  // Un error de la base (p. ej. falta correr schema.sql) no es "no tener hogar":
  // se lanza para que se vea, en vez de mandar a la persona a la bienvenida.
  if (householdRes.error) throw new Error(`No se pudo leer el hogar: ${householdRes.error.message}`);
  if (membersRes.error) throw new Error(`No se pudo leer a las personas: ${membersRes.error.message}`);
  const household = householdRes.data;
  const members = membersRes.data;

  if (!household || !members.some((m) => m.user_id === userId)) {
    return { status: "no-household", userId };
  }

  // "Hoy" depende del momento de la petición: io() evita que Next lo congele
  // al prerenderizar (Cache Components / prefetch con la sesión).
  await io();
  return { status: "ok", data: { userId, today: todayInBogota(), household, members } };
}
