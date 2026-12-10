import type { Item, Recipe } from "../types";

/** Test-only helpers for building synthetic items and recipes. */

export function makeItem(partial: Partial<Item> & { id: string }): Item {
  return { name: partial.id, source: "drop", ...partial };
}

export function makeRecipe(
  partial: Partial<Recipe> & {
    id: string;
    skillRequired: number;
    thresholds: Recipe["thresholds"];
  },
): Recipe {
  return {
    professionId: "test",
    name: partial.id,
    outputItemId: `${partial.id}-output`,
    outputQty: 1,
    materials: [],
    learnedFrom: { kind: "trainer" },
    verified: false,
    sourceNote: "test fixture",
    ...partial,
  };
}
