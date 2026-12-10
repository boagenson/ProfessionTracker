import type { GuideData, ProfessionSummary } from "./types";
import professionsJson from "../../data/professions.json";

import cookingProfession from "../../data/cooking/profession.json";
import cookingRecipes from "../../data/cooking/recipes.json";
import cookingRoute from "../../data/cooking/route.json";

import miningProfession from "../../data/mining/profession.json";
import miningRecipes from "../../data/mining/recipes.json";
import miningRoute from "../../data/mining/route.json";

/**
 * THE one index to register a profession guide in.
 * To add a guide: drop profession.json + recipes.json + route.json under
 * data/<id>/ and add one entry here. Nothing else changes — pages, the
 * home-grid "coming soon" state, and static params all derive from this map.
 */
const guides: Record<string, GuideData> = {
  cooking: {
    profession: cookingProfession as GuideData["profession"],
    recipes: cookingRecipes as GuideData["recipes"],
    route: cookingRoute as GuideData["route"],
  },
  mining: {
    profession: miningProfession as GuideData["profession"],
    recipes: miningRecipes as GuideData["recipes"],
    route: miningRoute as GuideData["route"],
  },
};

export const professions = professionsJson as ProfessionSummary[];

export function hasGuide(professionId: string): boolean {
  return professionId in guides;
}

export function getGuide(professionId: string): GuideData | null {
  return guides[professionId] ?? null;
}

export function guideIds(): string[] {
  return Object.keys(guides);
}
