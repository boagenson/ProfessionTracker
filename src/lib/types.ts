/**
 * Core data model for the WoW: Forever Profession Planner.
 * All money values are copper integers (1g = 100s = 10000c).
 */

export type ProfessionKind = "crafting" | "gathering";
export type ProfessionTier = "primary" | "secondary";

export interface Profession {
  id: string;
  name: string;
  kind: ProfessionKind;
  tier: ProfessionTier;
  /** Only enabled professions are plannable; the rest show as "coming soon". */
  enabled: boolean;
}

export type ItemSource = "vendor" | "gathered" | "crafted" | "drop";

export interface Item {
  id: string;
  name: string;
  source: ItemSource;
  /** Price at a vendor, in copper. Only for vendor-sold items. */
  vendorPriceCopper?: number;
}

export type RecipeLearnKind = "trainer" | "vendor" | "drop" | "blueprint" | "campsite";

export interface RecipeMaterial {
  itemId: string;
  qty: number;
}

export interface Recipe {
  id: string;
  professionId: string;
  name: string;
  outputItemId: string;
  outputQty: number;
  materials: RecipeMaterial[];
  /** Skill at which the recipe can first be crafted (= start of orange). */
  skillRequired: number;
  /** Colour thresholds. Orange below yellow; grey at `grey` and above. */
  thresholds: {
    yellow: number;
    green: number;
    grey: number;
  };
  learnedFrom: {
    kind: RecipeLearnKind;
    /** Free text: which trainer/vendor/boss, for display and verification. */
    detail?: string;
    /** Cost to learn (vendor recipe price, training fee), in copper. */
    costCopper?: number;
  };
  /** False until someone has checked every field in-game in WoW: Forever. */
  verified: boolean;
  sourceNote: string;
}

/** Rank training gates: skill cannot pass these values without training. */
export const RANK_GATES = [
  { atSkill: 75, rank: "Journeyman" },
  { atSkill: 150, rank: "Expert" },
  { atSkill: 225, rank: "Artisan" },
] as const;

export const SKILL_CAP = 300;

/** User-set prices in copper, keyed by item id. Overrides vendor prices. */
export type PriceMap = Record<string, number>;
