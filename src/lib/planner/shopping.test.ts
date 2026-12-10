import { describe, expect, it } from "vitest";
import { buildContext } from "./cost";
import { shoppingList } from "./shopping";
import type { CraftStep } from "./path";
import { makeItem, makeRecipe } from "./fixtures";

const items = [
  makeItem({ id: "cloth", source: "drop" }),
  makeItem({ id: "thread", source: "vendor", vendorPriceCopper: 10 }),
  makeItem({ id: "bolt", source: "crafted" }),
  makeItem({ id: "bag", source: "crafted" }),
];

const boltRecipe = makeRecipe({
  id: "bolt",
  outputItemId: "bolt",
  materials: [{ itemId: "cloth", qty: 2 }],
  skillRequired: 1,
  thresholds: { yellow: 10, green: 15, grey: 20 },
});

const bagRecipe = makeRecipe({
  id: "bag",
  outputItemId: "bag",
  materials: [
    { itemId: "bolt", qty: 3 },
    { itemId: "thread", qty: 1 },
  ],
  skillRequired: 15,
  thresholds: { yellow: 30, green: 40, grey: 50 },
});

const recipes = [boltRecipe, bagRecipe];

function craft(recipeId: string, expectedCrafts: number): CraftStep {
  return { type: "craft", recipeId, fromSkill: 0, toSkill: 0, expectedCrafts, expectedCostCopper: 0 };
}

describe("shoppingList", () => {
  it("nets intermediates produced by earlier steps against later consumption", () => {
    const ctx = buildContext(items, recipes, { cloth: 5 });
    // 10 bolts produced, then 4 bag crafts need 12 bolts -> 2 extra bolt crafts.
    const result = shoppingList([craft("bolt", 10), craft("bag", 3.5)], ctx);
    expect(result.buy).toEqual([
      { itemId: "cloth", qty: 24, unitCostCopper: 5, totalCostCopper: 120 },
      { itemId: "thread", qty: 4, unitCostCopper: 10, totalCostCopper: 40 },
    ]);
    expect(result.extraCrafts).toEqual([{ recipeId: "bolt", crafts: 2 }]);
    expect(result.totalCostCopper).toBe(160);
  });

  it("does not let later production feed earlier consumption", () => {
    const ctx = buildContext(items, recipes, { cloth: 5 });
    // Bags first: all 12 bolts are extra crafts; the 10 bolts made later don't help.
    const result = shoppingList([craft("bag", 4), craft("bolt", 10)], ctx);
    expect(result.buy.find((l) => l.itemId === "cloth")?.qty).toBe(44);
    expect(result.extraCrafts).toEqual([{ recipeId: "bolt", crafts: 12 }]);
  });

  it("rounds expected crafts up per step", () => {
    const ctx = buildContext(items, recipes, { cloth: 5 });
    const result = shoppingList([craft("bolt", 10.2)], ctx);
    expect(result.buy.find((l) => l.itemId === "cloth")?.qty).toBe(22);
  });

  it("respects multi-output recipes when expanding deficits", () => {
    const doubleBolt = { ...boltRecipe, outputQty: 2 };
    const ctx = buildContext(items, [doubleBolt, bagRecipe], { cloth: 5 });
    // 1 bag needs 3 bolts -> 2 crafts of a x2 recipe (4 bolts, 1 left over).
    const result = shoppingList([craft("bag", 1)], ctx);
    expect(result.extraCrafts).toEqual([{ recipeId: "bolt", crafts: 2 }]);
    expect(result.buy.find((l) => l.itemId === "cloth")?.qty).toBe(4);
  });

  it("marks the total unknown when a material has no price", () => {
    const ctx = buildContext(items, recipes, {});
    const result = shoppingList([craft("bolt", 5)], ctx);
    expect(result.buy).toEqual([
      { itemId: "cloth", qty: 10, unitCostCopper: null, totalCostCopper: null },
    ]);
    expect(result.totalCostCopper).toBeNull();
  });

  it("ignores train and gap steps", () => {
    const ctx = buildContext(items, recipes, { cloth: 5 });
    const result = shoppingList(
      [{ type: "train", rank: "Journeyman", atSkill: 75 }, { type: "gap", fromSkill: 1, toSkill: 2 }],
      ctx,
    );
    expect(result.buy).toEqual([]);
    expect(result.totalCostCopper).toBe(0);
  });
});
