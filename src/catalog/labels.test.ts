import { describe, expect, it } from "vitest";
import { staffRoleLabel } from "./labels";

describe("staffRoleLabel", () => {
  it("traduce los cargos conocidos y conserva la nota", () => {
    expect(staffRoleLabel("Director")).toBe("Dirección");
    expect(staffRoleLabel("Animation Director (ep 3)")).toBe("Dirección de animación (ep. 3)");
    expect(staffRoleLabel("Theme Song Performance (OP)")).toBe("Canción (OP)");
  });

  it("deja tal cual los cargos que no conoce", () => {
    expect(staffRoleLabel("Prop Design")).toBe("Prop Design");
  });
});
