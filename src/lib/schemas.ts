import { z } from "zod";
import { CATEGORIES } from "@/lib/categories";
import { isValidISODate } from "@/lib/dates";
import { PERSON_COLORS } from "@/lib/members";

const displayName = z
  .string()
  .trim()
  .min(1, "Escribe tu nombre")
  .max(40, "Máximo 40 caracteres");

export const loginSchema = z.object({
  email: z.email("Escribe un correo válido"),
  password: z.string().min(1, "Escribe tu contraseña"),
});

export const signUpSchema = z.object({
  email: z.email("Escribe un correo válido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

export const createHouseholdSchema = z.object({
  displayName,
  householdName: z.string().trim().max(60, "Máximo 60 caracteres"),
});

export const joinHouseholdSchema = z.object({
  displayName,
  code: z
    .string()
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, ""))
    .pipe(z.string().length(8, "El código tiene 8 caracteres")),
});

// ------------------------------------------------------------ montos y fechas

/** Monto en pesos: entero positivo (sin decimales). */
export const amountSchema = z
  .number({ error: "Escribe un monto" })
  .int("Sin decimales")
  .positive("El monto debe ser mayor que 0")
  .max(999_999_999_999, "Monto demasiado grande");

export const isoDateSchema = z
  .string()
  .refine(isValidISODate, "Escribe una fecha válida");

// ------------------------------------------------------------ movimientos

export const transactionSchema = z
  .object({
    kind: z.enum(["gasto", "ingreso"]),
    amount: amountSchema,
    date: isoDateSchema,
    made_by: z.string().min(1, "Elige quién lo hizo"),
    note: z
      .string()
      .trim()
      .max(120, "Máximo 120 caracteres")
      .transform((v) => v || null),
    category: z.enum(CATEGORIES).nullable(),
    card_id: z.string().nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.kind === "gasto" && !value.category) {
      ctx.addIssue({ code: "custom", path: ["category"], message: "Elige una categoría" });
    }
  })
  // Los ingresos no llevan categoría ni tarjeta.
  .transform((value) =>
    value.kind === "ingreso" ? { ...value, category: null, card_id: null } : value,
  );

export type TransactionInput = z.output<typeof transactionSchema>;

// ------------------------------------------------------------ tarjetas

const dayOfMonth = (label: string) =>
  z
    .number({ error: `Escribe el día de ${label}` })
    .int(`El día de ${label} debe ser un número entero`)
    .min(1, "Entre 1 y 31")
    .max(31, "Entre 1 y 31");

export const cardSchema = z.object({
  name: z.string().trim().min(1, "Escribe un nombre").max(40, "Máximo 40 caracteres"),
  holder: z.string().min(1, "Elige el titular"),
  cut_day: dayOfMonth("corte"),
  pay_day: dayOfMonth("pago"),
  credit_limit: amountSchema.nullable(),
});

export type CardInput = z.output<typeof cardSchema>;

// ------------------------------------------------------------ metas

export const goalSchema = z.object({
  name: z.string().trim().min(1, "Escribe un nombre").max(60, "Máximo 60 caracteres"),
  emoji: z
    .string()
    .trim()
    .max(16, "Usa un solo emoji")
    .transform((v) => v || "🎯"),
  target: amountSchema,
  target_date: isoDateSchema.nullable(),
});

export const contributionSchema = z.object({
  made_by: z.string().min(1, "Elige quién aporta"),
  amount: amountSchema,
  date: isoDateSchema,
});

// ------------------------------------------------------------ ajustes

export const memberNameSchema = z.object({ display_name: displayName });

export const memberColorSchema = z.object({ color: z.enum(PERSON_COLORS) });
