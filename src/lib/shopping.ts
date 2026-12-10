import type { LevelingRoute, Material, Recipe } from "./types";

export interface ShoppingLine {
  name: string;
  qty: number;
  /** First acquisition note seen for this material. */
  note?: string;
}

/**
 * Total materials for a leveling route, summed from its steps — never
 * hand-written. Craft steps contribute crafts × per-craft materials from the
 * primary recipe (alternatives replace a whole step, so they are listed as
 * swaps, not added). Milestone steps contribute their hand-in materials.
 * Lines keep first-appearance order, which follows the route chronologically.
 */
export function computeShoppingList(
  route: LevelingRoute,
  recipes: Recipe[],
): ShoppingLine[] {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const lines = new Map<string, ShoppingLine>();

  const add = (m: Material, times: number) => {
    const line = lines.get(m.name);
    if (line) {
      line.qty += m.qty * times;
      if (!line.note && m.note) line.note = m.note;
    } else {
      lines.set(m.name, { name: m.name, qty: m.qty * times, note: m.note });
    }
  };

  for (const step of route.steps) {
    if (step.kind === "craft") {
      const recipe = byId.get(step.recipeId);
      if (!recipe) throw new Error(`route references unknown recipe: ${step.recipeId}`);
      for (const m of recipe.materials) add(m, step.crafts);
    } else if (step.kind === "milestone") {
      for (const m of step.materials ?? []) add(m, 1);
    }
    // gather steps: you farm the nodes, nothing to buy.
  }

  return [...lines.values()];
}
