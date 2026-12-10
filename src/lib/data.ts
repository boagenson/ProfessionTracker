import type { Item, Profession, Recipe } from "./types";
import professionsJson from "../../data/professions.json";
import tailoringItems from "../../data/tailoring/items.json";
import tailoringRecipes from "../../data/tailoring/recipes.json";

export const professions = professionsJson as Profession[];

export interface ProfessionData {
  items: Item[];
  recipes: Recipe[];
}

/**
 * Registry of profession data files. To add a profession: drop its
 * items.json + recipes.json under data/<id>/, add one entry here, and set
 * enabled: true in data/professions.json.
 */
const registry: Record<string, ProfessionData> = {
  tailoring: {
    items: tailoringItems as Item[],
    recipes: tailoringRecipes as Recipe[],
  },
};

export function getProfessionData(professionId: string): ProfessionData | null {
  return registry[professionId] ?? null;
}

/** Structural checks on a profession's data files. Returns a list of problems. */
export function validateProfessionData(data: ProfessionData, professionId: string): string[] {
  const problems: string[] = [];
  const itemIds = new Set<string>();
  for (const item of data.items) {
    if (itemIds.has(item.id)) problems.push(`duplicate item id: ${item.id}`);
    itemIds.add(item.id);
  }
  const recipeIds = new Set<string>();
  const outputs = new Set<string>();
  for (const r of data.recipes) {
    const where = `recipe ${r.id}`;
    if (recipeIds.has(r.id)) problems.push(`duplicate recipe id: ${r.id}`);
    recipeIds.add(r.id);
    outputs.add(r.outputItemId);
    if (r.professionId !== professionId) problems.push(`${where}: professionId is ${r.professionId}`);
    if (!itemIds.has(r.outputItemId)) problems.push(`${where}: unknown output item ${r.outputItemId}`);
    if (r.outputQty < 1) problems.push(`${where}: outputQty < 1`);
    if (r.materials.length === 0) problems.push(`${where}: no materials`);
    for (const m of r.materials) {
      if (!itemIds.has(m.itemId)) problems.push(`${where}: unknown material ${m.itemId}`);
      if (m.qty < 1) problems.push(`${where}: material qty < 1 for ${m.itemId}`);
    }
    const { yellow, green, grey } = r.thresholds;
    if (!(r.skillRequired <= yellow && yellow <= green && green <= grey)) {
      problems.push(`${where}: thresholds not ordered (skill <= yellow <= green <= grey)`);
    }
    if (grey <= yellow) problems.push(`${where}: grey must be > yellow`);
    if (r.skillRequired < 1) problems.push(`${where}: skillRequired < 1`);
  }
  for (const item of data.items) {
    if (item.source === "crafted" && !outputs.has(item.id)) {
      problems.push(`crafted item ${item.id} has no producing recipe`);
    }
    if (item.source === "vendor" && item.vendorPriceCopper == null) {
      problems.push(`vendor item ${item.id} has no vendorPriceCopper`);
    }
  }
  return problems;
}
