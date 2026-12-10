import { describe, expect, it } from "vitest";
import { getProfessionData, professions, validateProfessionData } from "./data";
import { buildContext } from "./planner/cost";
import { planPath } from "./planner/path";

describe("professions.json", () => {
  it("lists the 12 Forever professions", () => {
    expect(professions).toHaveLength(12);
    expect(professions.filter((p) => p.tier === "secondary")).toHaveLength(3);
  });
  it("has data registered for every enabled profession", () => {
    for (const p of professions.filter((p) => p.enabled)) {
      expect(getProfessionData(p.id), `data for ${p.id}`).not.toBeNull();
    }
  });
});

describe("tailoring data files", () => {
  const data = getProfessionData("tailoring")!;

  it("pass structural validation", () => {
    expect(validateProfessionData(data, "tailoring")).toEqual([]);
  });

  it("can reach 300 from 1 once every drop material is priced", () => {
    // Give every unpriced item a token price so no recipe is blocked.
    const prices: Record<string, number> = {};
    for (const item of data.items) {
      if (item.vendorPriceCopper == null && item.source !== "crafted") prices[item.id] = 100;
    }
    const ctx = buildContext(data.items, data.recipes, prices);
    const plan = planPath({ recipes: data.recipes, fromSkill: 1, toSkill: 300, ctx });
    expect(plan.blockedRecipes).toEqual([]);
    expect(plan.hasGaps).toBe(false);
    expect(plan.steps.filter((s) => s.type === "train")).toHaveLength(3);
  });
});
