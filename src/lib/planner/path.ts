import type { Recipe } from "../types";
import { RANK_GATES } from "../types";
import { skillUpChance } from "./skillup";
import { recipeCraftCost, missingPriceItems, type PlannerContext } from "./cost";

export interface CraftStep {
  type: "craft";
  recipeId: string;
  fromSkill: number;
  toSkill: number;
  /** Expected (fractional) crafts over this range: sum of 1/chance per point. */
  expectedCrafts: number;
  /** Expected material cost over this range, copper. */
  expectedCostCopper: number;
}

export interface TrainStep {
  type: "train";
  rank: string;
  atSkill: number;
}

export interface GapStep {
  type: "gap";
  fromSkill: number;
  toSkill: number;
}

export type PlanStep = CraftStep | TrainStep | GapStep;

export interface BlockedRecipe {
  recipeId: string;
  missingPriceItemIds: string[];
}

export interface PlanResult {
  steps: PlanStep[];
  totalExpectedCostCopper: number;
  /** Recipe ids used by the plan, in order of first use. */
  usedRecipeIds: string[];
  /** Recipes skipped because a material in their chain has no price. */
  blockedRecipes: BlockedRecipe[];
  hasGaps: boolean;
}

export interface PlanInput {
  recipes: Recipe[];
  fromSkill: number;
  toSkill: number;
  ctx: PlannerContext;
}

/**
 * Cheapest expected path from fromSkill to toSkill.
 *
 * With the assumed mechanics, the skill-up chance at skill s depends only on
 * s and the recipe, so each point s -> s+1 is independent and a per-point
 * greedy choice (minimise craftCost / chance) is globally optimal. Costs are
 * materials only; recipe acquisition costs are reported, not optimised.
 */
export function planPath(input: PlanInput): PlanResult {
  const { recipes, fromSkill, toSkill, ctx } = input;

  // Cost per craft is independent of skill: compute once per recipe.
  const costById = new Map<string, number | null>();
  const blocked: BlockedRecipe[] = [];
  for (const r of recipes) {
    const cost = recipeCraftCost(r, ctx);
    costById.set(r.id, cost);
    if (cost == null) {
      blocked.push({ recipeId: r.id, missingPriceItemIds: missingPriceItems(r, ctx) });
    }
  }

  const steps: PlanStep[] = [];
  const usedRecipeIds: string[] = [];
  let totalExpectedCostCopper = 0;
  let hasGaps = false;

  const pushCraftPoint = (recipe: Recipe, skill: number, crafts: number, cost: number) => {
    const last = steps[steps.length - 1];
    if (last && last.type === "craft" && last.recipeId === recipe.id && last.toSkill === skill) {
      last.toSkill = skill + 1;
      last.expectedCrafts += crafts;
      last.expectedCostCopper += cost;
    } else {
      steps.push({
        type: "craft",
        recipeId: recipe.id,
        fromSkill: skill,
        toSkill: skill + 1,
        expectedCrafts: crafts,
        expectedCostCopper: cost,
      });
      if (!usedRecipeIds.includes(recipe.id)) usedRecipeIds.push(recipe.id);
    }
  };

  const pushGapPoint = (skill: number) => {
    hasGaps = true;
    const last = steps[steps.length - 1];
    if (last && last.type === "gap" && last.toSkill === skill) {
      last.toSkill = skill + 1;
    } else {
      steps.push({ type: "gap", fromSkill: skill, toSkill: skill + 1 });
    }
  };

  for (let s = fromSkill; s < toSkill; s++) {
    const gate = RANK_GATES.find((g) => g.atSkill === s);
    if (gate) steps.push({ type: "train", rank: gate.rank, atSkill: gate.atSkill });

    let best: { recipe: Recipe; perPoint: number; chance: number } | null = null;
    for (const r of recipes) {
      const cost = costById.get(r.id);
      if (cost == null) continue;
      const chance = skillUpChance(r, s);
      if (chance <= 0) continue;
      const perPoint = cost / chance;
      if (
        !best ||
        perPoint < best.perPoint ||
        (perPoint === best.perPoint && chance > best.chance) ||
        (perPoint === best.perPoint && chance === best.chance && r.id < best.recipe.id)
      ) {
        best = { recipe: r, perPoint, chance };
      }
    }

    if (!best) {
      pushGapPoint(s);
      continue;
    }

    totalExpectedCostCopper += best.perPoint;
    pushCraftPoint(best.recipe, s, 1 / best.chance, best.perPoint);
  }

  return { steps, totalExpectedCostCopper, usedRecipeIds, blockedRecipes: blocked, hasGaps };
}
