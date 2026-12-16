export const CATEGORIES = [
  "Vivienda",
  "Mercado",
  "Servicios",
  "Transporte",
  "Salud",
  "Salidas",
  "Ocio",
  "Suscripciones",
  "Ropa",
  "Hogar",
  "Otros",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_EMOJI: Record<Category, string> = {
  Vivienda: "🏠",
  Mercado: "🛒",
  Servicios: "💡",
  Transporte: "🚌",
  Salud: "🩺",
  Salidas: "🍽️",
  Ocio: "🎬",
  Suscripciones: "📺",
  Ropa: "👕",
  Hogar: "🛋️",
  Otros: "📦",
};

export function isCategory(value: string | null | undefined): value is Category {
  return CATEGORIES.includes(value as Category);
}
