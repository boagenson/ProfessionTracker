import { unitCost, type PlannerContext } from "./cost";
import type { PlanStep } from "./path";

export interface ShoppingLine {
  itemId: string;
  qty: number;
  unitCostCopper: number | null;
  totalCostCopper: number | null;
}

export interface ExtraCraft {
  recipeId: string;
  crafts: number;
}

export interface ShoppingResult {
  /** Raw (non-crafted) items to buy or gather, consolidated. */
  buy: ShoppingLine[];
  /**
   * Crafts of intermediates needed beyond what the plan's own steps produce
   * (e.g. extra bolts for a bag when earlier bolt crafts don't cover it).
   */
  extraCrafts: ExtraCraft[];
  /** Sum of buy lines, or null when any line has no known price. */
  totalCostCopper: number | null;
}

/**
 * Consolidated shopping list for a plan.
 *
 * Walks craft steps in order, with per-step expected crafts rounded UP.
 * Crafted materials are drawn from what earlier steps produced; any deficit
 * becomes extra crafts of the producing recipe, expanded recursively into raw
 * materials. Production is only netted chronologically: bolts crafted at 125
 * cannot feed a bag sewn at 90.
 */
export function shoppingList(steps: PlanStep[], ctx: PlannerContext): ShoppingResult {
  const buyQty = new Map<string, number>();
  const extraCrafts = new Map<string, number>();
  const inventory = new Map<string, number>();

  const consume = (itemId: string, qty: number, visiting: Set<string>) => {
    if (qty <= 0) return;
    const item = ctx.itemsById.get(itemId);
    const producer = ctx.recipesByOutput.get(itemId);
    const craftable = item?.source === "crafted" && producer && !visiting.has(itemId);
    if (!craftable) {
      buyQty.set(itemId, (buyQty.get(itemId) ?? 0) + qty);
      return;
    }
    const have = inventory.get(itemId) ?? 0;
    const fromStock = Math.min(have, qty);
    inventory.set(itemId, have - fromStock);
    const deficit = qty - fromStock;
    if (deficit <= 0) return;
    const crafts = Math.ceil(deficit / producer.outputQty);
    extraCrafts.set(producer.id, (extraCrafts.get(producer.id) ?? 0) + crafts);
    const nextVisiting = new Set(visiting);
    nextVisiting.add(itemId);
    for (const m of producer.materials) consume(m.itemId, m.qty * crafts, nextVisiting);
    const leftover = crafts * producer.outputQty - deficit;
    if (leftover > 0) inventory.set(itemId, (inventory.get(itemId) ?? 0) + leftover);
  };

  for (const step of steps) {
    if (step.type !== "craft") continue;
    const recipe = ctx.recipesById.get(step.recipeId);
    if (!recipe) continue;
    const crafts = Math.ceil(step.expectedCrafts);
    for (const m of recipe.materials) consume(m.itemId, m.qty * crafts, new Set([recipe.outputItemId]));
    inventory.set(
      recipe.outputItemId,
      (inventory.get(recipe.outputItemId) ?? 0) + crafts * recipe.outputQty,
    );
  }

  const buy: ShoppingLine[] = [...buyQty.entries()]
    .map(([itemId, qty]) => {
      const unit = unitCost(itemId, ctx);
      return {
        itemId,
        qty,
        unitCostCopper: unit,
        totalCostCopper: unit == null ? null : unit * qty,
      };
    })
    .sort((a, b) => a.itemId.localeCompare(b.itemId));

  let totalCostCopper: number | null = 0;
  for (const line of buy) {
    if (line.totalCostCopper == null) {
      totalCostCopper = null;
      break;
    }
    totalCostCopper += line.totalCostCopper;
  }

  return {
    buy,
    extraCrafts: [...extraCrafts.entries()]
      .map(([recipeId, crafts]) => ({ recipeId, crafts }))
      .sort((a, b) => a.recipeId.localeCompare(b.recipeId)),
    totalCostCopper,
  };
}
