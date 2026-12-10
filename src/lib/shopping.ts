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
 *
 * Intermediates (bolts, bars) are netted out: whatever the route's own craft
 * steps produce is subtracted from what later steps consume. Any shortfall is
 * expanded into the producing recipe's materials, so the list only ever asks
 * for things you buy or gather.
 *
 * Lines keep first-appearance order, which follows the route chronologically.
 */
export function computeShoppingList(
  route: LevelingRoute,
  recipes: Recipe[],
): ShoppingLine[] {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const producerOf = new Map<string, Recipe>();
  for (const r of recipes) {
    if (r.produces && !producerOf.has(r.produces.name)) producerOf.set(r.produces.name, r);
  }

  const lines = new Map<string, ShoppingLine>();
  const produced = new Map<string, number>();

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
      for (const part of [{ recipeId: step.recipeId, crafts: step.crafts }, ...(step.also ?? [])]) {
        const r = byId.get(part.recipeId);
        if (!r) throw new Error(`route references unknown recipe: ${part.recipeId}`);
        for (const m of r.materials) add(m, part.crafts);
        if (r.produces) {
          const { name, qty } = r.produces;
          produced.set(name, (produced.get(name) ?? 0) + qty * part.crafts);
        }
      }
    } else if (step.kind === "milestone") {
      for (const m of step.materials ?? []) add(m, 1);
    }
    // gather steps: you farm the nodes, nothing to buy.
  }

  // Net intermediates against what the route already crafts; expand any
  // shortfall into raw materials. Repeat until no craftable line is left over
  // (an expansion can itself introduce an intermediate).
  for (let pass = 0; pass < 10; pass++) {
    let changed = false;
    for (const line of [...lines.values()]) {
      const producer = producerOf.get(line.name);
      if (!producer || !producer.produces) continue;
      const shortfall = line.qty - (produced.get(line.name) ?? 0);
      produced.delete(line.name);
      if (producer.produces.shortfall === "buy") {
        // Buy any extra as-is; no further expansion needed.
        if (shortfall > 0) line.qty = shortfall;
        else lines.delete(line.name);
        continue;
      }
      lines.delete(line.name);
      changed = true;
      if (shortfall > 0) {
        const crafts = Math.ceil(shortfall / producer.produces.qty);
        for (const m of producer.materials) add(m, crafts);
      }
    }
    if (!changed) break;
  }

  return [...lines.values()];
}
