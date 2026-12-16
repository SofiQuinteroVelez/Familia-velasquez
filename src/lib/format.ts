const copFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Formatea un monto en pesos colombianos, sin decimales: "$ 1.250.000". */
export function formatCOP(amount: number): string {
  return copFormatter.format(Math.round(amount));
}

const plainNumber = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

/** Monto escrito por la persona ("1.250.000" o "1250000") → número, o null si está vacío. */
export function parseAmountInput(text: string): number | null {
  const digits = text.replace(/\D/g, "");
  return digits ? Number(digits) : null;
}

/** Número → texto con separador de miles para el campo de monto ("1.250.000"). */
export function formatAmountInput(value: number | null): string {
  return value === null ? "" : plainNumber.format(value);
}
