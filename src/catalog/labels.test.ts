import { describe, expect, it } from "vitest";
import { departmentOf, staffRoleLabel } from "./labels";

describe("staffRoleLabel", () => {
  it("traduce los cargos conocidos y conserva la nota", () => {
    expect(staffRoleLabel("Director")).toBe("Dirección");
    expect(staffRoleLabel("Animation Director (ep 3)")).toBe("Dirección de animación (ep. 3)");
    expect(staffRoleLabel("Theme Song Performance (OP)")).toBe("Canción (OP)");
  });

  it("deja tal cual los cargos que no conoce", () => {
    expect(staffRoleLabel("Lead Wrangler")).toBe("Lead Wrangler");
  });
});

describe("departmentOf", () => {
  it.each([
    ["Director", "direction"],
    ["Assistant Director", "direction"],
    ["Animation Director (ep 3)", "animation"],
    ["Key Animation", "animation"],
    ["Character Design", "design"],
    ["Series Composition", "story"],
    ["Original Creator", "story"],
    ["Music", "sound"],
    ["Theme Song Performance (OP)", "sound"],
    ["Director of Photography", "photography"],
    ["Producer", "production"],
    ["Translator", "other"],
  ])("%s → %s", (role, department) => {
    expect(departmentOf(role)).toBe(department);
  });
});
