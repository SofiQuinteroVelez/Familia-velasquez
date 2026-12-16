import { describe, expect, it } from "vitest";
import { goalProgress, monthsBetween } from "./goals";

const goal = (target: number, target_date: string | null = null) => ({ id: "g1", target, target_date });
const aporte = (made_by: string, amount: number, goal_id = "g1") => ({ goal_id, made_by, amount });

describe("monthsBetween", () => {
  it("cuenta meses completos", () => {
    expect(monthsBetween("2026-12-15", "2027-02-15")).toBe(2);
    expect(monthsBetween("2026-12-15", "2027-02-10")).toBe(1);
    expect(monthsBetween("2026-12-15", "2026-12-31")).toBe(0);
  });
});

describe("goalProgress", () => {
  it("suma lo ahorrado, el porcentaje y lo aportado por cada persona", () => {
    const p = goalProgress(goal(1_000_000), [aporte("a", 300_000), aporte("b", 150_000), aporte("a", 50_000), aporte("x", 999, "otra")], "2026-12-15");
    expect(p.saved).toBe(500_000);
    expect(p.remaining).toBe(500_000);
    expect(p.percent).toBe(50);
    expect(p.byPerson.get("a")).toBe(350_000);
    expect(p.byPerson.get("b")).toBe(150_000);
    expect(p.status).toBe("en-curso");
    expect(p.monthlyNeeded).toBeNull();
  });

  it("calcula cuánto ahorrar al mes (restante / meses restantes)", () => {
    const p = goalProgress(goal(1_000_000, "2027-06-15"), [aporte("a", 400_000)], "2026-12-15");
    expect(p.monthsLeft).toBe(6);
    expect(p.monthlyNeeded).toBe(100_000);
  });

  it("usa mínimo 1 mes y redondea hacia arriba", () => {
    const p = goalProgress(goal(100_000, "2026-12-31"), [aporte("a", 1)], "2026-12-15");
    expect(p.monthsLeft).toBe(1);
    expect(p.monthlyNeeded).toBe(99_999);
    expect(goalProgress(goal(100, "2027-03-15"), [], "2026-12-15").monthlyNeeded).toBe(34);
  });

  it("la fecha objetivo de hoy todavía no está vencida", () => {
    expect(goalProgress(goal(100, "2026-12-15"), [], "2026-12-15").status).toBe("en-curso");
  });

  it("marca fecha vencida", () => {
    const p = goalProgress(goal(100, "2026-12-14"), [], "2026-12-15");
    expect(p.status).toBe("vencida");
    expect(p.monthlyNeeded).toBeNull();
  });

  it("cumplida tiene prioridad sobre vencida", () => {
    const p = goalProgress(goal(100, "2026-01-01"), [aporte("a", 120)], "2026-12-15");
    expect(p.status).toBe("cumplida");
    expect(p.percent).toBe(100);
    expect(p.remaining).toBe(0);
  });

  it("no muestra 100 % antes de cumplirla", () => {
    expect(goalProgress(goal(1000), [aporte("a", 999)], "2026-12-15").percent).toBe(99);
  });
});
