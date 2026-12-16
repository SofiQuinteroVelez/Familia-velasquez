import { CATEGORY_EMOJI, isCategory } from "@/lib/categories";
import { formatCOP } from "@/lib/format";
import type { CategoryTotal } from "@/lib/summary";

/**
 * Lista de barras horizontales (una sola serie): el largo es relativo a la
 * categoría mayor; monto y porcentaje van escritos, no solo en la barra.
 */
export function CategoryBars({ data }: { data: CategoryTotal[] }) {
  const max = data[0]?.total ?? 0;
  const sum = data.reduce((s, d) => s + d.total, 0);

  return (
    <ul className="flex flex-col gap-3">
      {data.map((d) => {
        const share = sum > 0 ? Math.round((d.total / sum) * 100) : 0;
        const width = max > 0 ? Math.max((d.total / max) * 100, 2) : 0;
        return (
          <li key={d.category}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
              <span className="truncate">
                <span aria-hidden>{isCategory(d.category) ? CATEGORY_EMOJI[d.category] : "📦"} </span>
                {d.category}
              </span>
              <span className="shrink-0">
                <span className="tabular font-semibold">{formatCOP(d.total)}</span>
                <span className="tabular ml-1.5 text-xs text-muted">{share} %</span>
              </span>
            </div>
            <div className="h-2 rounded-full bg-surface-2" aria-hidden>
              <div className="h-full rounded-full bg-foreground/75" style={{ width: `${width}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
