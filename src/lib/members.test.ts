import { describe, expect, it } from "vitest";
import { PERSON_COLORS, colorAvailable, withColors } from "./members";

describe("colores de las personas", () => {
  it("no se puede elegir el mismo color de la otra persona", () => {
    expect(colorAvailable("morado", "morado")).toBe(false);
  });

  it("bloquea los pares que se confunden, en ambos sentidos", () => {
    expect(colorAvailable("azul", "morado")).toBe(false);
    expect(colorAvailable("morado", "azul")).toBe(false);
    expect(colorAvailable("ambar", "naranja")).toBe(false);
    expect(colorAvailable("rosa", "turquesa")).toBe(false);
  });

  it("permite los demás pares y cualquier color si no hay otra persona", () => {
    expect(colorAvailable("naranja", "morado")).toBe(true);
    expect(colorAvailable("turquesa", "azul")).toBe(true);
    for (const c of PERSON_COLORS) expect(colorAvailable(c, undefined)).toBe(true);
  });

  it("cada color deja al menos 3 opciones a la otra persona", () => {
    for (const mine of PERSON_COLORS) {
      expect(PERSON_COLORS.filter((c) => colorAvailable(c, mine)).length).toBeGreaterThanOrEqual(3);
    }
  });

  it("usa el color guardado y ordena por fecha de alta", () => {
    const members = withColors([
      { user_id: "b", display_name: "Beto", created_at: "2026-12-02T00:00:00Z", color: "azul" },
      { user_id: "a", display_name: "Ana", created_at: "2026-12-01T00:00:00Z", color: "rosa" },
    ]);
    expect(members.map((m) => [m.display_name, m.color])).toEqual([
      ["Ana", "rosa"],
      ["Beto", "azul"],
    ]);
  });

  it("si llega un color desconocido, usa morado / naranja según el orden", () => {
    const members = withColors([
      { user_id: "a", display_name: "Ana", created_at: "2026-12-01T00:00:00Z", color: "verde" },
      { user_id: "b", display_name: "Beto", created_at: "2026-12-02T00:00:00Z", color: "" },
    ]);
    expect(members.map((m) => m.color)).toEqual(["morado", "naranja"]);
  });
});
