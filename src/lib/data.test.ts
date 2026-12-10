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
      const extras = step.also ?? [];
      for (const ref of [
        { recipeId: step.recipeId, crafts: step.crafts },
        ...extras,
        ...(step.alternatives ?? []),
      ]) {
        expect(recipeIds, ref.recipeId).toContain(ref.recipeId);
        const recipe = guide.recipes.find((r) => r.id === ref.recipeId)!;
        expect(recipe.skillLearned, ref.recipeId).toBeLessThanOrEqual(step.from);
        if (recipe.thresholds) {
          // The step must end before the recipe goes gray.
          expect(step.to, ref.recipeId).toBeLessThanOrEqual(recipe.thresholds.gray);
        }
        // Crafts must cover the range; a primary shares the range with its extras.
        const isExtra = extras.some((e) => e === ref);
        if (!isExtra) {
          const covered =
            ref.recipeId === step.recipeId && ref.crafts === step.crafts
              ? step.crafts + extras.reduce((n, e) => n + e.crafts, 0)
              : ref.crafts;
          expect(covered, ref.recipeId).toBeGreaterThanOrEqual(step.to - step.from);
        }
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

describe("tailoring shopping list nets out bolts", () => {
  const guide = getGuide("tailoring")!;
  const list = computeShoppingList(guide.route, guide.recipes);
  const qty = (name: string) => list.find((l) => l.name === name)?.qty;

  it("lists only raw cloth, never bolts", () => {
    for (const bolt of [
      "Bolt of Linen Cloth",
      "Bolt of Woolen Cloth",
      "Bolt of Silk Cloth",
      "Bolt of Mageweave",
      "Bolt of Runecloth",
    ]) {
      expect(qty(bolt), bolt).toBeUndefined();
    }
  });

  it("expands bolt shortfalls into cloth (matches the source route's totals)", () => {
    expect(qty("Linen Cloth")).toBe(60);
    expect(qty("Wool Cloth")).toBe(111);
    expect(qty("Silk Cloth")).toBe(812); // 203 bolts × 4
    expect(qty("Mageweave Cloth")).toBe(720); // 144 bolts × 5
    expect(qty("Runecloth")).toBe(3585); // 717 bolts × 5
  });

  it("sums vendor thread and dye", () => {
    expect(qty("Coarse Thread")).toBe(28);
    expect(qty("Fine Thread")).toBe(124);
    expect(qty("Blue Dye")).toBe(10);
    expect(qty("Red Dye")).toBe(108);
    expect(qty("Silken Thread")).toBe(98);
    expect(qty("Heavy Silken Thread")).toBe(44);
    expect(qty("Rune Thread")).toBe(132);
  });

  it("sums the other materials", () => {
    expect(qty("Heavy Leather")).toBe(30);
    expect(qty("Rugged Leather")).toBe(276);
    expect(qty("Ironweb Spider Silk")).toBe(155);
  });
});

describe("mining shopping list nets out bars", () => {
  const guide = getGuide("mining")!;
  const list = computeShoppingList(guide.route, guide.recipes);
  const qty = (name: string) => list.find((l) => l.name === name)?.qty;

  it("doesn't ask you to buy bars the route already smelts", () => {
    expect(qty("Copper Bar")).toBeUndefined();
    expect(qty("Tin Bar")).toBeUndefined();
    expect(qty("Copper Ore")).toBe(140);
    expect(qty("Tin Ore")).toBe(70);
  });
});

/**
 * Each guide's computed shopping list must reproduce the totals published by
 * its source guide (wow-professions.com), which were cross-checked by hand.
 * Vial counts are exact per-craft sums; the source pads them slightly.
 */
describe("shopping lists match the source guides", () => {
  const listFor = (id: string) => {
    const guide = getGuide(id)!;
    const list = computeShoppingList(guide.route, guide.recipes);
    return (name: string) => list.find((l) => l.name === name)?.qty;
  };

  it("alchemy: oils are netted, herbs match", () => {
    const qty = listFor("alchemy");
    expect(qty("Fire Oil")).toBeUndefined();
    expect(qty("Stonescale Oil")).toBeUndefined();
    expect(qty("Firefin Snapper")).toBe(40);
    expect(qty("Stonescale Eel")).toBe(47);
    expect(qty("Peacebloom")).toBe(83);
    expect(qty("Stranglekelp")).toBe(112);
    expect(qty("Kingsblood")).toBe(51);
    expect(qty("Liferoot")).toBe(67);
    expect(qty("Sungrass")).toBe(63);
    expect(qty("Empty Vial")).toBe(153);
    expect(qty("Leaded Vial")).toBe(165);
    expect(qty("Crystal Vial")).toBe(68);
  });

  it("blacksmithing: grinding stones are netted, shortfall expanded", () => {
    const qty = listFor("blacksmithing");
    expect(qty("Coarse Grinding Stone")).toBeUndefined();
    expect(qty("Heavy Grinding Stone")).toBeUndefined();
    expect(qty("Solid Grinding Stone")).toBeUndefined();
    expect(qty("Rough Stone")).toBe(198);
    expect(qty("Coarse Stone")).toBe(120);
    expect(qty("Heavy Stone")).toBe(90);
    expect(qty("Solid Stone")).toBe(88);
    expect(qty("Bronze Bar")).toBe(238);
    expect(qty("Iron Bar")).toBe(240);
    expect(qty("Mithril Bar")).toBe(520);
    // 240-300 on the Imperial Plate path, quest hand-ins included.
    expect(qty("Thorium Bar")).toBe(1910);
    expect(qty("Star Ruby")).toBe(67);
  });

  it("enchanting: dust totals", () => {
    const qty = listFor("enchanting");
    expect(qty("Mote of Magic")).toBe(20);
    expect(qty("Strange Dust")).toBe(259);
    expect(qty("Soul Dust")).toBe(61);
    expect(qty("Vision Dust")).toBe(68);
    expect(qty("Dream Dust")).toBe(104);
    expect(qty("Illusion Dust")).toBe(88);
  });

  it("engineering: parts are netted, raw materials match", () => {
    const qty = listFor("engineering");
    for (const part of [
      "Rough Blasting Powder",
      "Handful of Copper Bolts",
      "Silver Contact",
      "Heavy Blasting Powder",
      "Gold Power Core",
      "Solid Blasting Powder",
      "Mithril Casing",
      "Unstable Trigger",
      "Dense Blasting Powder",
    ]) {
      expect(qty(part), part).toBeUndefined();
    }
    expect(qty("Copper Bar")).toBe(62);
    expect(qty("Bronze Bar")).toBe(201);
    expect(qty("Iron Bar")).toBe(9);
    expect(qty("Solid Stone")).toBe(138);
    expect(qty("Mithril Bar")).toBe(167);
    expect(qty("Thorium Bar")).toBe(111);
  });

  it("leatherworking: leather shortfall is bought, not expanded", () => {
    const qty = listFor("leatherworking");
    expect(qty("Light Leather")).toBe(247);
    expect(qty("Heavy Leather")).toBe(292);
    expect(qty("Ruined Leather Scraps")).toBe(105);
    expect(qty("Medium Leather")).toBe(152);
    expect(qty("Cured Medium Hide")).toBeUndefined();
    expect(qty("Fine Leather Belt")).toBeUndefined();
    expect(qty("Salt")).toBe(105);
    expect(qty("Thick Leather")).toBe(614);
    expect(qty("Silken Thread")).toBe(198);
    expect(qty("Rugged Leather")).toBe(974);
  });

  it("first aid: cloth totals", () => {
    const qty = listFor("first-aid");
    expect(qty("Linen Cloth")).toBe(180);
    expect(qty("Wool Cloth")).toBe(163);
    expect(qty("Silk Cloth")).toBe(141);
    expect(qty("Mageweave Cloth")).toBe(108);
    expect(qty("Runecloth")).toBe(71);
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
