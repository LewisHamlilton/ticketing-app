import { it, expect } from "vitest";
import { preset, validate } from "@/features/admin/plan";
import { formatPresets } from "@/features/auditorium/lib/format-presets";
const categories = [
  { name: "Standard", id: "a", isAccessible: false, colorHex: null },
];
it.each(Object.keys(formatPresets))(
  "validates %s and rejects duplicate placement",
  (key) => {
    const p = preset(key, "a");
    validate(p, categories);
    p.seats.push(p.seats[0]);
    expect(() => validate(p, categories)).toThrow("overlap");
  },
);
