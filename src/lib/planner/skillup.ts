import type { Recipe } from "../types";

export type RecipeColour = "orange" | "yellow" | "green" | "grey";

/** Colour of a recipe at a given skill, or null if not yet learnable/craftable. */
export function colourAt(recipe: Recipe, skill: number): RecipeColour | null {
  if (skill < recipe.skillRequired) return null;
  const { yellow, green, grey } = recipe.thresholds;
  if (skill < yellow) return "orange";
  if (skill < green) return "yellow";
  if (skill < grey) return "green";
  return "grey";
}

/**
 * Chance that one craft at `skill` grants a skill point.
 * Assumed Forever mechanic (verify): 100% while orange, then falling
 * linearly: chance = (grey - skill) / (grey - yellow). 0 at grey and above.
 */
export function skillUpChance(recipe: Recipe, skill: number): number {
  if (skill < recipe.skillRequired) return 0;
  const { yellow, grey } = recipe.thresholds;
  if (skill < yellow) return 1;
  if (skill >= grey) return 0;
  return Math.min(1, Math.max(0, (grey - skill) / (grey - yellow)));
}

/** Expected number of crafts to gain the single point from `skill` to `skill + 1`. */
export function expectedCraftsForPoint(recipe: Recipe, skill: number): number {
  const chance = skillUpChance(recipe, skill);
  return chance > 0 ? 1 / chance : Infinity;
}
