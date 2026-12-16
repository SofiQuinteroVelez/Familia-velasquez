import type { Tables } from "@/types/database";

export type MemberRow = Pick<Tables<"members">, "user_id" | "display_name" | "created_at">;

export type HouseholdData = {
  userId: string;
  /** Hoy en Bogotá ("YYYY-MM-DD"), calculado en el servidor para que la hidratación coincida. */
  today: string;
  household: Pick<Tables<"households">, "id" | "name" | "invite_code">;
  members: MemberRow[];
};

export type PersonColor = "person-1" | "person-2";

export type Member = MemberRow & { color: PersonColor };

/**
 * Asigna el color fijo de cada persona: quien creó el hogar es morado y
 * quien se unió, naranja. Los miembros llegan ordenados por fecha de alta.
 */
export function withColors(members: MemberRow[]): Member[] {
  return [...members]
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.user_id.localeCompare(b.user_id))
    .map((m, i) => ({ ...m, color: i === 0 ? "person-1" : "person-2" }));
}

/** Clases de Tailwind para el punto de color de cada persona. */
export const dotClass: Record<PersonColor, string> = {
  "person-1": "bg-person-1",
  "person-2": "bg-person-2",
};

export const textClass: Record<PersonColor, string> = {
  "person-1": "text-person-1",
  "person-2": "text-person-2",
};
