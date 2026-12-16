import { describe, expect, it } from "vitest";
import { monthTotals, totalsByCategory } from "./summary";

const tx = (kind: "gasto" | "ingreso", amount: number, category: string | null = null) => ({ kind, amount, category });

describe("resumen del mes", () => {
  it("ingresos, gastos y lo que queda (puede ser negativo)", () => {
    expect(monthTotals([tx("ingreso", 1000), tx("gasto", 300), tx("gasto", 200)])).toEqual({ ingresos: 1000, gastos: 500, queda: 500 });
    expect(monthTotals([tx("gasto", 300)]).queda).toBe(-300);
  });

  it("gasto por categoría, de mayor a menor, sin ingresos", () => {
    expect(
      totalsByCategory([
        tx("gasto", 100, "Mercado"),
        tx("gasto", 500, "Vivienda"),
        tx("gasto", 150, "Mercado"),
        tx("ingreso", 9999),
        tx("gasto", 50, null),
      ]),
    ).toEqual([
      { category: "Vivienda", total: 500 },
      { category: "Mercado", total: 250 },
      { category: "Otros", total: 50 },
    ]);
  });
});
