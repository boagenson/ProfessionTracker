import type { Item, PriceMap, Recipe } from "../types";

/** Everything cost computations need, prebuilt once per plan run. */
export interface PlannerContext {
  itemsById: Map<string, Item>;
  recipesById: Map<string, Recipe>;
  /** First recipe producing each item id (Phase 1: one producer per item). */
  recipesByOutput: Map<string, Recipe>;
  /** User-entered prices (copper). Overrides vendor prices and craft costs. */
  prices: PriceMap;
}

export function buildContext(items: Item[], recipes: Recipe[], prices: PriceMap): PlannerContext {
  const itemsById = new Map(items.map((i) => [i.id, i]));
  const recipesById = new Map(recipes.map((r) => [r.id, r]));
  const recipesByOutput = new Map<string, Recipe>();
  for (const r of recipes) {
    if (!recipesByOutput.has(r.outputItemId)) recipesByOutput.set(r.outputItemId, r);
  }
  return { itemsById, recipesById, recipesByOutput, prices };
}

/**
 * Cost of one unit of an item, in copper, or null if unknown.
 * Priority: user price > vendor price > cost to craft it (for crafted items).
 */
export function unitCost(itemId: string, ctx: PlannerContext, seen?: Set<string>): number | null {
  const user = ctx.prices[itemId];
  if (user != null) return user;
  const item = ctx.itemsById.get(itemId);
  if (!item) return null;
  if (item.vendorPriceCopper != null) return item.vendorPriceCopper;
  if (item.source === "crafted") {
    if (seen?.has(itemId)) return null; // cycle guard
    const recipe = ctx.recipesByOutput.get(itemId);
    if (!recipe) return null;
    const nextSeen = new Set(seen);
    nextSeen.add(itemId);
    const craft = recipeCraftCost(recipe, ctx, nextSeen);
    return craft == null ? null : craft / recipe.outputQty;
  }
  return null;
}

/** Cost of the materials for one craft, in copper, or null if any material is unpriceable. */
export function recipeCraftCost(recipe: Recipe, ctx: PlannerContext, seen?: Set<string>): number | null {
  let total = 0;
  for (const m of recipe.materials) {
    const u = unitCost(m.itemId, ctx, seen);
    if (u == null) return null;
    total += u * m.qty;
  }
  return total;
}

/**
 * The leaf item ids (non-craftable ends of the chain) that have no price and
 * therefore block this recipe from costing. Empty when the recipe is costable.
 */
export function missingPriceItems(recipe: Recipe, ctx: PlannerContext, seen?: Set<string>): string[] {
  const missing = new Set<string>();
  const visit = (itemId: string, path: Set<string>) => {
    if (ctx.prices[itemId] != null) return;
    const item = ctx.itemsById.get(itemId);
    if (!item) {
      missing.add(itemId);
      return;
    }
    if (item.vendorPriceCopper != null) return;
    if (item.source === "crafted" && !path.has(itemId)) {
      const producer = ctx.recipesByOutput.get(itemId);
      if (producer) {
        const nextPath = new Set(path);
        nextPath.add(itemId);
        for (const m of producer.materials) visit(m.itemId, nextPath);
        return;
      }
    }
    missing.add(itemId);
  };
  for (const m of recipe.materials) visit(m.itemId, seen ?? new Set());
  return [...missing];
}
