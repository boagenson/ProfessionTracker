import type { GuideData, ProfessionSummary } from "./types";
import professionsJson from "../../data/professions.json";

import cookingProfession from "../../data/cooking/profession.json";
import cookingRecipes from "../../data/cooking/recipes.json";
import cookingRoute from "../../data/cooking/route.json";

import miningProfession from "../../data/mining/profession.json";
import miningRecipes from "../../data/mining/recipes.json";
import miningRoute from "../../data/mining/route.json";

import skinningProfession from "../../data/skinning/profession.json";
import skinningRecipes from "../../data/skinning/recipes.json";
import skinningRoute from "../../data/skinning/route.json";

import herbalismProfession from "../../data/herbalism/profession.json";
import herbalismRecipes from "../../data/herbalism/recipes.json";
import herbalismRoute from "../../data/herbalism/route.json";

import tailoringProfession from "../../data/tailoring/profession.json";
import tailoringRecipes from "../../data/tailoring/recipes.json";
import tailoringRoute from "../../data/tailoring/route.json";

import alchemyProfession from "../../data/alchemy/profession.json";
import alchemyRecipes from "../../data/alchemy/recipes.json";
import alchemyRoute from "../../data/alchemy/route.json";

import blacksmithingProfession from "../../data/blacksmithing/profession.json";
import blacksmithingRecipes from "../../data/blacksmithing/recipes.json";
import blacksmithingRoute from "../../data/blacksmithing/route.json";

import enchantingProfession from "../../data/enchanting/profession.json";
import enchantingRecipes from "../../data/enchanting/recipes.json";
import enchantingRoute from "../../data/enchanting/route.json";

import engineeringProfession from "../../data/engineering/profession.json";
import engineeringRecipes from "../../data/engineering/recipes.json";
import engineeringRoute from "../../data/engineering/route.json";

import leatherworkingProfession from "../../data/leatherworking/profession.json";
import leatherworkingRecipes from "../../data/leatherworking/recipes.json";
import leatherworkingRoute from "../../data/leatherworking/route.json";

import firstAidProfession from "../../data/first-aid/profession.json";
import firstAidRecipes from "../../data/first-aid/recipes.json";
import firstAidRoute from "../../data/first-aid/route.json";

import fishingProfession from "../../data/fishing/profession.json";
import fishingRecipes from "../../data/fishing/recipes.json";
import fishingRoute from "../../data/fishing/route.json";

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
  skinning: {
    profession: skinningProfession as GuideData["profession"],
    recipes: skinningRecipes as GuideData["recipes"],
    route: skinningRoute as GuideData["route"],
  },
  herbalism: {
    profession: herbalismProfession as GuideData["profession"],
    recipes: herbalismRecipes as GuideData["recipes"],
    route: herbalismRoute as GuideData["route"],
  },
  tailoring: {
    profession: tailoringProfession as GuideData["profession"],
    recipes: tailoringRecipes as GuideData["recipes"],
    route: tailoringRoute as GuideData["route"],
  },
  alchemy: {
    profession: alchemyProfession as GuideData["profession"],
    recipes: alchemyRecipes as GuideData["recipes"],
    route: alchemyRoute as GuideData["route"],
  },
  blacksmithing: {
    profession: blacksmithingProfession as GuideData["profession"],
    recipes: blacksmithingRecipes as GuideData["recipes"],
    route: blacksmithingRoute as GuideData["route"],
  },
  enchanting: {
    profession: enchantingProfession as GuideData["profession"],
    recipes: enchantingRecipes as GuideData["recipes"],
    route: enchantingRoute as GuideData["route"],
  },
  engineering: {
    profession: engineeringProfession as GuideData["profession"],
    recipes: engineeringRecipes as GuideData["recipes"],
    route: engineeringRoute as GuideData["route"],
  },
  leatherworking: {
    profession: leatherworkingProfession as GuideData["profession"],
    recipes: leatherworkingRecipes as GuideData["recipes"],
    route: leatherworkingRoute as GuideData["route"],
  },
  "first-aid": {
    profession: firstAidProfession as GuideData["profession"],
    recipes: firstAidRecipes as GuideData["recipes"],
    route: firstAidRoute as GuideData["route"],
  },
  fishing: {
    profession: fishingProfession as GuideData["profession"],
    recipes: fishingRecipes as GuideData["recipes"],
    route: fishingRoute as GuideData["route"],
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
