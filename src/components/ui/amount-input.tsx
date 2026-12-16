"use client";

import { formatAmountInput, parseAmountInput } from "@/lib/format";
import { Input } from "./form";

/** Campo de monto en pesos con separador de miles mientras se escribe. */
export function AmountInput({
  id,
  value,
  onChange,
  invalid,
  autoFocus,
}: {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  invalid?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">$</span>
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder="0"
        value={formatAmountInput(value)}
        onChange={(e) => onChange(parseAmountInput(e.target.value))}
        aria-invalid={invalid}
        className="tabular pl-7 text-lg font-semibold"
      />
    </div>
  );
}
