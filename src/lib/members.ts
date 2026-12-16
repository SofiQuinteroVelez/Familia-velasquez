import type { Tables } from "@/types/database";

export type MemberRow = Pick<Tables<"members">, "user_id" | "display_name" | "created_at" | "color">;

export type HouseholdData = {
  userId: string;
  /** Hoy en Bogotá ("YYYY-MM-DD"), calculado en el servidor para que la hidratación coincida. */
  today: string;
  household: Pick<Tables<"households">, "id" | "name" | "invite_code">;
  members: MemberRow[];
};

/** Colores que puede elegir cada persona (deben coincidir con el CHECK de members.color). */
export const PERSON_COLORS = ["morado", "naranja", "azul", "turquesa", "rosa", "ambar"] as const;
export type PersonColor = (typeof PERSON_COLORS)[number];

export const COLOR_LABEL: Record<PersonColor, string> = {
  morado: "Morado",
  naranja: "Naranja",
  azul: "Azul",
  turquesa: "Turquesa",
  rosa: "Rosa",
  ambar: "Ámbar",
};

/**
 * Pares que no se distinguen bien (validados en modo claro y oscuro, también con
 * daltonismo): si una persona tiene uno, la otra no puede elegir el otro.
 */
const CLASHES: [PersonColor, PersonColor][] = [
  ["morado", "azul"],
  ["naranja", "ambar"],
  ["turquesa", "rosa"],
];

export function isPersonColor(value: string): value is PersonColor {
  return (PERSON_COLORS as readonly string[]).includes(value);
}

/** ¿Se puede elegir `color` si la otra persona tiene `other`? */
export function colorAvailable(color: PersonColor, other: PersonColor | undefined): boolean {
  if (!other) return true;
  if (color === other) return false;
  return !CLASHES.some(([a, b]) => (a === color && b === other) || (b === color && a === other));
}

export type Member = Omit<MemberRow, "color"> & { color: PersonColor };

/**
 * Ordena a las personas por fecha de alta y asegura un color válido
 * (si llegara uno desconocido, se usa morado / naranja según el orden).
 */
export function withColors(members: MemberRow[]): Member[] {
  return [...members]
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.user_id.localeCompare(b.user_id))
    .map((m, i) => ({
      ...m,
      color: isPersonColor(m.color) ? m.color : i === 0 ? "morado" : "naranja",
    }));
}

/** Clases de Tailwind para el punto de color de cada persona (literales para que Tailwind las genere). */
export const dotClass: Record<PersonColor, string> = {
  morado: "bg-pc-morado",
  naranja: "bg-pc-naranja",
  azul: "bg-pc-azul",
  turquesa: "bg-pc-turquesa",
  rosa: "bg-pc-rosa",
  ambar: "bg-pc-ambar",
};

export const textClass: Record<PersonColor, string> = {
  morado: "text-pc-morado",
  naranja: "text-pc-naranja",
  azul: "text-pc-azul",
  turquesa: "text-pc-turquesa",
  rosa: "text-pc-rosa",
  ambar: "text-pc-ambar",
};
