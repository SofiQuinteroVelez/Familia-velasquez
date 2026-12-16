import { describe, expect, it } from "vitest";
import {
  buildStatements,
  currentCut,
  dueStatus,
  payDateFor,
  periodStart,
  statementCutFor,
  summarizeCard,
  usageLevel,
  type CardLike,
  type CardPurchase,
} from "./cards";

const card = (cut_day: number, pay_day: number, paid_cuts: string[] = []): CardLike => ({
  id: "card-1",
  cut_day,
  pay_day,
  paid_cuts,
});

let seq = 0;
const buy = (date: string, amount: number, card_id = "card-1"): CardPurchase => ({
  id: `tx-${++seq}`,
  kind: "gasto",
  amount,
  date,
  card_id,
});

describe("corte 30 / pago 15", () => {
  const rules = { cut_day: 30, pay_day: 15 };

  it("una compra antes del corte cae en el corte de ese mes y se paga el 15 del mes siguiente", () => {
    const cut = statementCutFor("2026-11-10", 30);
    expect(cut).toBe("2026-11-30");
    expect(payDateFor(cut, rules)).toBe("2026-12-15");
  });

  it("una compra después del corte cae en el corte del mes siguiente", () => {
    expect(statementCutFor("2026-12-31", 30)).toBe("2027-01-30");
  });

  it("en febrero el corte 30 se limita al último día del mes", () => {
    expect(statementCutFor("2026-02-10", 30)).toBe("2026-02-28");
    expect(payDateFor("2026-02-28", rules)).toBe("2026-03-15");
    // Una compra el 1 de marzo ya es del corte de marzo.
    expect(statementCutFor("2026-03-01", 30)).toBe("2026-03-30");
  });
});

describe("corte 31 en febrero", () => {
  it("se limita al 28 en año normal", () => {
    expect(statementCutFor("2026-02-15", 31)).toBe("2026-02-28");
  });

  it("se limita al 29 en año bisiesto", () => {
    expect(statementCutFor("2028-02-15", 31)).toBe("2028-02-29");
    expect(statementCutFor("2028-02-29", 31)).toBe("2028-02-29");
  });

  it("los meses de 30 días cortan el 30 y los de 31 el 31", () => {
    expect(statementCutFor("2026-04-30", 31)).toBe("2026-04-30");
    expect(statementCutFor("2026-05-01", 31)).toBe("2026-05-31");
  });

  it("el periodo de marzo empieza el día siguiente al corte de febrero", () => {
    expect(periodStart("2026-03-31", 31)).toBe("2026-03-01");
    expect(periodStart("2028-03-31", 31)).toBe("2028-03-01");
  });

  it("el pago también se limita al último día del mes", () => {
    // Corte 20, pago 31 (mismo mes): en febrero se paga el 28.
    expect(payDateFor("2026-02-20", { cut_day: 20, pay_day: 31 })).toBe("2026-02-28");
    // Corte 31, pago 31 (pay_day <= cut_day → mes siguiente): corte de enero se paga el 28 feb.
    expect(payDateFor("2026-01-31", { cut_day: 31, pay_day: 31 })).toBe("2026-02-28");
  });
});

describe("pago el mismo mes", () => {
  it("si pay_day > cut_day se paga el mismo mes del corte", () => {
    const rules = { cut_day: 5, pay_day: 20 };
    const cut = statementCutFor("2026-06-03", rules.cut_day);
    expect(cut).toBe("2026-06-05");
    expect(payDateFor(cut, rules)).toBe("2026-06-20");
  });

  it("si pay_day == cut_day se paga el mes siguiente", () => {
    expect(payDateFor("2026-06-15", { cut_day: 15, pay_day: 15 })).toBe("2026-07-15");
  });
});

describe("compra el mismo día del corte", () => {
  it("pertenece al extracto que corta ese día", () => {
    expect(statementCutFor("2026-11-30", 30)).toBe("2026-11-30");
    expect(statementCutFor("2026-12-01", 30)).toBe("2026-12-30");
  });

  it("el día del corte el extracto sigue abierto; al día siguiente queda por pagar", () => {
    const c = card(30, 15);
    const purchases = [buy("2026-11-30", 100_000)];

    const onCutDay = summarizeCard(c, purchases, "2026-11-30");
    expect(onCutDay.current.cut).toBe("2026-11-30");
    expect(onCutDay.current.isOpen).toBe(true);
    expect(onCutDay.current.total).toBe(100_000);
    expect(onCutDay.due).toHaveLength(0);

    const nextDay = summarizeCard(c, purchases, "2026-12-01");
    expect(nextDay.current.cut).toBe("2026-12-30");
    expect(nextDay.current.total).toBe(0);
    expect(nextDay.due.map((s) => [s.cut, s.pay, s.total])).toEqual([
      ["2026-11-30", "2026-12-15", 100_000],
    ]);
  });
});

describe("cambio de año", () => {
  it("una compra después del corte de diciembre cae en el corte de enero del año siguiente", () => {
    expect(statementCutFor("2026-12-20", 15)).toBe("2027-01-15");
  });

  it("el corte de diciembre con pago el mes siguiente se paga en enero", () => {
    expect(payDateFor("2026-12-30", { cut_day: 30, pay_day: 15 })).toBe("2027-01-15");
  });

  it("el periodo de enero empieza en diciembre del año anterior", () => {
    expect(periodStart("2027-01-15", 15)).toBe("2026-12-16");
  });

  it("los extractos se ordenan correctamente entre años", () => {
    const statements = buildStatements(
      card(15, 5),
      [buy("2026-12-10", 1), buy("2026-12-20", 2), buy("2027-01-20", 3)],
      "2027-01-20",
    );
    expect(statements.map((s) => s.cut)).toEqual(["2027-02-15", "2027-01-15", "2026-12-15"]);
    expect(statements.find((s) => s.cut === "2027-01-15")?.total).toBe(2);
  });
});

describe("estados de extracto", () => {
  it("un extracto pagado no queda por pagar", () => {
    const c = card(30, 15, ["2026-11-30"]);
    const s = summarizeCard(c, [buy("2026-11-05", 50_000)], "2026-12-10");
    expect(s.due).toHaveLength(0);
    expect(s.paid.map((p) => p.cut)).toEqual(["2026-11-30"]);
  });

  it("un extracto cerrado con total 0 no queda por pagar", () => {
    const s = summarizeCard(card(30, 15), [], "2026-12-10");
    expect(s.due).toHaveLength(0);
  });

  it("ignora ingresos y compras de otras tarjetas", () => {
    const c = card(30, 15);
    const s = summarizeCard(
      c,
      [
        buy("2026-12-05", 10_000),
        buy("2026-12-05", 99_000, "otra"),
        { ...buy("2026-12-05", 77_000), kind: "ingreso" },
      ],
      "2026-12-10",
    );
    expect(s.current.total).toBe(10_000);
  });

  it("el cupo usado suma el ciclo actual y los extractos por pagar", () => {
    const s = summarizeCard(card(30, 15), [buy("2026-11-05", 300_000), buy("2026-12-05", 200_000)], "2026-12-10");
    expect(s.used).toBe(500_000);
    expect(s.daysToCut).toBe(20);
  });

  it("el ciclo actual se calcula aunque no haya compras", () => {
    expect(currentCut("2026-12-15", 30)).toBe("2026-12-30");
    expect(summarizeCard(card(30, 15), [], "2026-12-15").current.total).toBe(0);
  });
});

describe("alertas", () => {
  it("días restantes y nivel de la fecha de pago", () => {
    expect(dueStatus("2026-12-20", "2026-12-10")).toEqual({ daysLeft: 10, level: "normal" });
    expect(dueStatus("2026-12-15", "2026-12-10")).toEqual({ daysLeft: 5, level: "pronto" });
    expect(dueStatus("2026-12-10", "2026-12-10")).toEqual({ daysLeft: 0, level: "pronto" });
    expect(dueStatus("2026-12-09", "2026-12-10")).toEqual({ daysLeft: -1, level: "vencido" });
    expect(dueStatus("2027-01-02", "2026-12-30")).toEqual({ daysLeft: 3, level: "pronto" });
  });

  it("uso del cupo", () => {
    expect(usageLevel(100, null)).toBeNull();
    expect(usageLevel(500, 1000)?.level).toBe("bajo");
    expect(usageLevel(501, 1000)?.level).toBe("medio");
    expect(usageLevel(800, 1000)?.level).toBe("medio");
    expect(usageLevel(801, 1000)?.level).toBe("alto");
  });
});
