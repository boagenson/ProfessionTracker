import { describe, expect, it } from "vitest";
import { buildContext, missingPriceItems, recipeCraftCost, unitCost } from "./cost";
import { makeItem, makeRecipe } from "./fixtures";

const items = [
  makeItem({ id: "thread", source: "vendor", vendorPriceCopper: 10 }),
  makeItem({ id: "cloth", source: "drop" }),
  makeItem({ id: "bolt", source: "crafted" }),
  makeItem({ id: "shirt", source: "crafted" }),
  makeItem({ id: "ouro-a", source: "crafted" }),
  makeItem({ id: "ouro-b", source: "crafted" }),
];

const boltRecipe = makeRecipe({
  id: "bolt",
  outputItemId: "bolt",
  outputQty: 2,
  materials: [{ itemId: "cloth", qty: 4 }],
  skillRequired: 1,
  thresholds: { yellow: 10, green: 15, grey: 20 },
});

const shirtRecipe = makeRecipe({
  id: "shirt",
  outputItemId: "shirt",
  materials: [
    { itemId: "bolt", qty: 3 },
    { itemId: "thread", qty: 2 },
  ],
  skillRequired: 1,
  thresholds: { yellow: 10, green: 15, grey: 20 },
});

// ouro-a requires ouro-b which requires ouro-a: a cycle.
const ouroA = makeRecipe({
  id: "ouro-a",
  outputItemId: "ouro-a",
  materials: [{ itemId: "ouro-b", qty: 1 }],
  skillRequired: 1,
  thresholds: { yellow: 10, green: 15, grey: 20 },
});
const ouroB = makeRecipe({
  id: "ouro-b",
  outputItemId: "ouro-b",
  materials: [{ itemId: "ouro-a", qty: 1 }],
  skillRequired: 1,
  thresholds: { yellow: 10, green: 15, grey: 20 },
});

const recipes = [boltRecipe, shirtRecipe, ouroA, ouroB];

describe("unitCost", () => {
  it("uses the vendor price by default", () => {
    const ctx = buildContext(items, recipes, {});
    expect(unitCost("thread", ctx)).toBe(10);
  });
  it("lets a user price override the vendor price, even to 0", () => {
    const ctx = buildContext(items, recipes, { thread: 0 });
    expect(unitCost("thread", ctx)).toBe(0);
  });
  it("is null for an unpriced drop item", () => {
    const ctx = buildContext(items, recipes, {});
    expect(unitCost("cloth", ctx)).toBeNull();
  });
  it("derives a crafted item's cost from its recipe, divided by output qty", () => {
    const ctx = buildContext(items, recipes, { cloth: 5 });
    // bolt: 4 cloth * 5c = 20c for 2 bolts -> 10c each
    expect(unitCost("bolt", ctx)).toBe(10);
  });
  it("prefers a user price on the crafted item itself", () => {
    const ctx = buildContext(items, recipes, { cloth: 5, bolt: 3 });
    expect(unitCost("bolt", ctx)).toBe(3);
  });
  it("is null when the chain bottoms out in an unpriced item", () => {
    const ctx = buildContext(items, recipes, {});
    expect(unitCost("bolt", ctx)).toBeNull();
  });
  it("survives recipe cycles by returning null", () => {
    const ctx = buildContext(items, recipes, {});
    expect(unitCost("ouro-a", ctx)).toBeNull();
  });
});

describe("recipeCraftCost", () => {
  it("sums material costs for one craft", () => {
    const ctx = buildContext(items, recipes, { cloth: 5 });
    // shirt: 3 bolts * 10c + 2 thread * 10c = 50c
    expect(recipeCraftCost(shirtRecipe, ctx)).toBe(50);
  });
  it("is null when any material is unpriceable", () => {
    const ctx = buildContext(items, recipes, {});
    expect(recipeCraftCost(shirtRecipe, ctx)).toBeNull();
  });
});

describe("missingPriceItems", () => {
  it("names the unpriced leaf, not the crafted intermediate", () => {
    const ctx = buildContext(items, recipes, {});
    expect(missingPriceItems(shirtRecipe, ctx)).toEqual(["cloth"]);
  });
  it("is empty once the chain is priceable", () => {
    const ctx = buildContext(items, recipes, { cloth: 5 });
    expect(missingPriceItems(shirtRecipe, ctx)).toEqual([]);
  });
});
