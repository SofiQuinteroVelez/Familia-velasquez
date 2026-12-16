import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  daysInMonth,
  isValidISODate,
  monthRange,
  shiftYearMonth,
  todayInBogota,
} from "./dates";

describe("dates", () => {
  it("hoy se calcula en Bogotá (UTC−5), no en UTC", () => {
    // 2026-12-16 03:00 UTC = 2026-12-15 22:00 en Bogotá.
    expect(todayInBogota(new Date("2026-12-16T03:00:00Z"))).toBe("2026-12-15");
    expect(todayInBogota(new Date("2026-12-16T05:00:00Z"))).toBe("2026-12-16");
  });

  it("días del mes y años bisiestos", () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it("rango del mes", () => {
    expect(monthRange("2026-02")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
  });

  it("navegación de meses entre años", () => {
    expect(shiftYearMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftYearMonth("2027-01", -1)).toBe("2026-12");
  });

  it("aritmética de días", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(daysBetween("2026-12-30", "2027-01-15")).toBe(16);
  });

  it("valida fechas", () => {
    expect(isValidISODate("2026-02-29")).toBe(false);
    expect(isValidISODate("2028-02-29")).toBe(true);
    expect(isValidISODate("2026-13-01")).toBe(false);
    expect(isValidISODate("")).toBe(false);
  });
});
