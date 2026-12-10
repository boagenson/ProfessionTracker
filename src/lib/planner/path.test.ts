import { describe, expect, it } from "vitest";
import { buildContext } from "./cost";
import { planPath, type CraftStep } from "./path";
import { makeItem, makeRecipe } from "./fixtures";

const items = [
  makeItem({ id: "mat-a", source: "vendor", vendorPriceCopper: 10 }),
  makeItem({ id: "mat-b", source: "vendor", vendorPriceCopper: 30 }),
  makeItem({ id: "mat-x", source: "drop" }),
  makeItem({ id: "a-out", source: "crafted" }),
  makeItem({ id: "b-out", source: "crafted" }),
  makeItem({ id: "x-out", source: "crafted" }),
];

// Cheap recipe that goes grey at 20.
const recipeA = makeRecipe({
  id: "a",
  outputItemId: "a-out",
  materials: [{ itemId: "mat-a", qty: 1 }],
  skillRequired: 1,
  thresholds: { yellow: 10, green: 15, grey: 20 },
});

// Pricier recipe that stays orange for longer.
const recipeB = makeRecipe({
  id: "b",
  outputItemId: "b-out",
  materials: [{ itemId: "mat-b", qty: 1 }],
  skillRequired: 10,
  thresholds: { yellow: 30, green: 40, grey: 50 },
});

// Recipe blocked by an unpriced drop material.
const recipeX = makeRecipe({
  id: "x",
  outputItemId: "x-out",
  materials: [{ itemId: "mat-x", qty: 1 }],
  skillRequired: 1,
  thresholds: { yellow: 30, green: 40, grey: 50 },
});

const ctx = buildContext(items, [recipeA, recipeB, recipeX], {});

describe("planPath", () => {
  it("uses the only available recipe at low skill", () => {
    const plan = planPath({ recipes: [recipeA, recipeB], fromSkill: 1, toSkill: 5, ctx });
    expect(plan.steps).toHaveLength(1);
    const step = plan.steps[0] as CraftStep;
    expect(step.recipeId).toBe("a");
    expect(step.fromSkill).toBe(1);
    expect(step.toSkill).toBe(5);
    expect(step.expectedCrafts).toBe(4);
    expect(step.expectedCostCopper).toBe(40);
  });

  it("switches recipes when cost/chance crosses over", () => {
    // Per point: A costs 10/chance, B costs 30.
    // At s=16, A: 10/0.4 = 25 (keep A). At s=17, A: 10/0.3 = 33.3 (switch to B).
    const plan = planPath({ recipes: [recipeA, recipeB], fromSkill: 1, toSkill: 20, ctx });
    const crafts = plan.steps.filter((s): s is CraftStep => s.type === "craft");
    expect(crafts.map((s) => [s.recipeId, s.fromSkill, s.toSkill])).toEqual([
      ["a", 1, 17],
      ["b", 17, 20],
    ]);
    expect(plan.usedRecipeIds).toEqual(["a", "b"]);
  });

  it("accumulates expected crafts as sum of 1/chance per point", () => {
    const plan = planPath({ recipes: [recipeA], fromSkill: 10, toSkill: 12, ctx });
    const step = plan.steps[0] as CraftStep;
    // s=10: chance 1; s=11: chance 0.9.
    expect(step.expectedCrafts).toBeCloseTo(1 + 1 / 0.9);
    expect(step.expectedCostCopper).toBeCloseTo(10 + 10 / 0.9);
    expect(plan.totalExpectedCostCopper).toBeCloseTo(step.expectedCostCopper);
  });

  it("inserts rank training gates at 75, 150, 225", () => {
    const wide = makeRecipe({
      id: "wide",
      outputItemId: "a-out",
      materials: [{ itemId: "mat-a", qty: 1 }],
      skillRequired: 1,
      thresholds: { yellow: 290, green: 295, grey: 300 },
    });
    const plan = planPath({ recipes: [wide], fromSkill: 70, toSkill: 80, ctx });
    expect(plan.steps.map((s) => s.type)).toEqual(["craft", "train", "craft"]);
    const train = plan.steps[1];
    expect(train).toMatchObject({ type: "train", rank: "Journeyman", atSkill: 75 });
  });

  it("reports a gap when no recipe can level a range", () => {
    const plan = planPath({ recipes: [recipeA], fromSkill: 1, toSkill: 30, ctx });
    expect(plan.hasGaps).toBe(true);
    expect(plan.steps.at(-1)).toMatchObject({ type: "gap", fromSkill: 20, toSkill: 30 });
  });

  it("excludes and reports recipes blocked by missing prices", () => {
    const plan = planPath({ recipes: [recipeA, recipeX], fromSkill: 1, toSkill: 20, ctx });
    expect(plan.blockedRecipes).toEqual([{ recipeId: "x", missingPriceItemIds: ["mat-x"] }]);
    expect(plan.usedRecipeIds).toEqual(["a"]);
  });

  it("uses a blocked recipe once its material gets a price", () => {
    const pricedCtx = buildContext(items, [recipeA, recipeB, recipeX], { "mat-x": 1 });
    const plan = planPath({ recipes: [recipeA, recipeX], fromSkill: 1, toSkill: 30, ctx: pricedCtx });
    expect(plan.blockedRecipes).toEqual([]);
    expect(plan.hasGaps).toBe(false);
    expect(plan.usedRecipeIds).toContain("x");
  });
});
