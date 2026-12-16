"use client";

import { formatYearMonth, shiftYearMonth, type YearMonth } from "@/lib/dates";

export function MonthSelector({
  value,
  onChange,
}: {
  value: YearMonth;
  onChange: (value: YearMonth) => void;
}) {
  const arrow =
    "flex size-10 items-center justify-center rounded-full text-xl text-muted transition hover:bg-surface-2 hover:text-foreground";
  return (
    <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-1 py-1">
      <button type="button" className={arrow} onClick={() => onChange(shiftYearMonth(value, -1))} aria-label="Mes anterior">
        ‹
      </button>
      <p className="font-semibold" aria-live="polite">
        {formatYearMonth(value)}
      </p>
      <button type="button" className={arrow} onClick={() => onChange(shiftYearMonth(value, 1))} aria-label="Mes siguiente">
        ›
      </button>
    </div>
  );
}
