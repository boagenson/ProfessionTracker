import { describe, expect, it } from "vitest";
import { getGuide, guideIds, hasGuide, professions } from "./data";
import { computeShoppingList } from "./shopping";
import { skillColorAt, SKILL_CAP } from "./types";

describe("profession registry", () => {
  it("every guide id exists in data/professions.json", () => {
    const ids = new Set(professions.map((p) => p.id));
    for (const id of guideIds()) expect(ids, `guide ${id}`).toContain(id);
  });

  it("profession ids are unique", () => {
    const ids = professions.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe.each(guideIds())("guide data: %s", (id) => {
  const guide = getGuide(id)!;
  const recipeIds = new Set(guide.recipes.map((r) => r.id));

  it("is registered consistently", () => {
    expect(hasGuide(id)).toBe(true);
    expect(guide.profession.id).toBe(id);
    expect(guide.route.professionId).toBe(id);
  });

  it("recipe ids are unique and thresholds are ordered", () => {
    expect(recipeIds.size).toBe(guide.recipes.length);
    for (const r of guide.recipes) {
      if (r.thresholds) {
        const { orange, yellow, green, gray } = r.thresholds;
        expect(orange, r.id).toBe(r.skillLearned);
        expect(orange, r.id).toBeLessThan(yellow);
        expect(yellow, r.id).toBeLessThan(green);
        expect(green, r.id).toBeLessThan(gray);
      }
      // Missing data is only allowed on entries explicitly marked unverified.
      if (r.materials.length === 0) expect(r.verified, `${r.id} has no materials`).toBe(false);
    }
  });

  it("route steps are contiguous from 1 to the skill cap", () => {
    let skill = 1;
    for (const step of guide.route.steps) {
      if (step.kind === "craft" || step.kind === "gather") {
        expect(step.from, `step at ${step.from}`).toBe(skill);
        expect(step.to).toBeGreaterThan(step.from);
        skill = step.to;
      } else {
        // A milestone must be reachable by the time it appears in the route.
        expect(step.at).toBeLessThanOrEqual(skill);
      }
    }
    expect(skill).toBe(SKILL_CAP);
  });

  it("gather steps name at least one zone", () => {
    for (const step of guide.route.steps) {
      if (step.kind === "gather") {
        expect(step.zones.length, `gather ${step.from}-${step.to}`).toBeGreaterThan(0);
      }
    }
  });

  it("route references only known recipes, with crafting-range sanity", () => {
    for (const step of guide.route.steps) {
      if (step.kind !== "craft") continue;
      for (const ref of [
        { recipeId: step.recipeId, crafts: step.crafts },
        ...(step.alternatives ?? []),
      ]) {
        expect(recipeIds, ref.recipeId).toContain(ref.recipeId);
        const recipe = guide.recipes.find((r) => r.id === ref.recipeId)!;
        expect(recipe.skillLearned, ref.recipeId).toBeLessThanOrEqual(step.from);
        if (recipe.thresholds) {
          // The step must end before the recipe goes gray.
          expect(step.to, ref.recipeId).toBeLessThanOrEqual(recipe.thresholds.gray);
        }
        expect(ref.crafts).toBeGreaterThanOrEqual(step.to - step.from);
      }
    }
  });

  it("new-in-Forever recipes are filterable in the data layer", () => {
    const flagged = guide.recipes.filter((r) => r.newInForever);
    expect(flagged.length).toBeGreaterThan(0);
  });
});

describe("cooking shopping list (computed, not hand-written)", () => {
  const guide = getGuide("cooking")!;
  const list = computeShoppingList(guide.route, guide.recipes);
  const qty = (name: string) => list.find((l) => l.name === name)?.qty;

  it("sums per-step materials", () => {
    expect(qty("Raw Brilliant Smallfish")).toBe(55);
    expect(qty("Raw Longjaw Mud Snapper")).toBe(55);
    expect(qty("Raw Bristle Whisker Catfish")).toBe(53);
    expect(qty("Tangy Clam Meat")).toBe(28);
    expect(qty("Raptor Flesh")).toBe(55);
    expect(qty("Raw Spotted Yellowtail")).toBe(72);
    expect(qty("Raw Nightfin Snapper")).toBe(18);
    expect(qty("Refreshing Spring Water")).toBe(18);
  });

  it("merges a material used by several steps", () => {
    // 28 for Goblin Deviled Clams + 55 for Roast Raptor
    expect(qty("Hot Spices")).toBe(83);
  });

  it("includes milestone hand-ins (Clamlette Surprise)", () => {
    expect(qty("Giant Egg")).toBe(12);
    expect(qty("Zesty Clam Meat")).toBe(10);
    expect(qty("Alterac Swiss")).toBe(20);
  });

  it("excludes alternatives", () => {
    expect(qty("Raw Mithril Head Trout")).toBeUndefined();
    expect(qty("Raw Redgill")).toBeUndefined();
  });
});

describe("skillColorAt", () => {
  const t = { orange: 100, yellow: 140, green: 160, gray: 180 };
  it("maps skill to in-game difficulty colors", () => {
    expect(skillColorAt(t, 100)).toBe("orange");
    expect(skillColorAt(t, 139)).toBe("orange");
    expect(skillColorAt(t, 140)).toBe("yellow");
    expect(skillColorAt(t, 160)).toBe("green");
    expect(skillColorAt(t, 179)).toBe("green");
    expect(skillColorAt(t, 180)).toBe("gray");
  });
});
