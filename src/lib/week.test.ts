import { describe, expect, it } from "vitest";
import { formatAgo, formatWeekRange, startOfWeek, weekDays } from "./week";

describe("semanas", () => {
  it("la semana empieza en lunes", () => {
    const sat = new Date(2026, 10, 28, 15, 0); // sábado 28 nov 2026
    const monday = startOfWeek(sat);
    expect(monday.getDay()).toBe(1);
    expect(monday.getDate()).toBe(23);
    expect(startOfWeek(sat, 1).getDate()).toBe(30);
    expect(weekDays(monday).map((d) => d.getDate())).toEqual([23, 24, 25, 26, 27, 28, 29]);
  });

  it("un domingo pertenece a la semana que empezó el lunes anterior", () => {
    expect(startOfWeek(new Date(2026, 10, 29)).getDate()).toBe(23);
  });

  it("formatea el rango y el tiempo transcurrido", () => {
    expect(formatWeekRange(new Date(2026, 10, 23))).toBe("23 – 29 nov");
    expect(formatWeekRange(new Date(2026, 11, 28))).toBe("28 dic – 3 ene");
    expect(formatAgo(5 * 60_000)).toBe("hace 5 min");
    expect(formatAgo(3 * 3_600_000)).toBe("hace 3 h");
    expect(formatAgo(50 * 3_600_000)).toBe("hace 2 d");
  });
});
