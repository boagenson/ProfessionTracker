/**
 * Data model for the WoW: Forever profession guides.
 * Everything a guide page renders comes from JSON files shaped like this —
 * see SCHEMAS.md for the documented schemas with examples.
 */

/** Gathering professions collect, crafting professions make, secondary ones are free for everyone. */
export type ProfessionType = "gathering" | "crafting" | "secondary";

/** One entry in data/professions.json — the site-wide profession registry. */
export interface ProfessionSummary {
  id: string;
  name: string;
  type: ProfessionType;
  /** One-liner for the home-page card. */
  summary: string;
}

export interface Trainer {
  name: string;
  location: string;
}

export interface SkillTier {
  rank: string;
  /** [min, max] skill covered by this rank. */
  skillRange: [number, number];
  /** How the rank is unlocked (trainer, book, quest…). */
  unlock: string;
}

/** data/<profession>/profession.json — metadata for one guided profession. */
export interface ProfessionDetail {
  id: string;
  name: string;
  type: ProfessionType;
  overview: string[];
  /** What WoW: Forever changed for this profession. */
  foreverNotes: string[];
  tiers: SkillTier[];
  trainers: {
    alliance: Trainer[];
    horde: Trainer[];
  };
}

export interface Material {
  name: string;
  qty: number;
  /** Where to get it, for display in material lists. */
  note?: string;
}

export type RecipeSourceKind =
  | "trainer"
  | "vendor"
  | "world-drop"
  | "dungeon-boss"
  | "quest";

/**
 * Skill levels at which the recipe's difficulty color changes.
 * orange: first craftable (guaranteed skill-up), yellow/green: falling
 * skill-up chance, gray: no skill-ups at or above this value.
 */
export interface Thresholds {
  orange: number;
  yellow: number;
  green: number;
  gray: number;
}

/** One entry in data/<profession>/recipes.json. */
export interface Recipe {
  id: string;
  name: string;
  /** Added by WoW: Forever (not in Classic) — rendered with a badge. */
  newInForever: boolean;
  /** False until every field has been checked in game on Forever 1.60. */
  verified: boolean;
  skillLearned: number;
  /** Omitted when not yet documented. */
  thresholds?: Thresholds;
  /** Empty array = materials not yet documented (only valid when verified is false). */
  materials: Material[];
  source: {
    kind: RecipeSourceKind;
    detail?: string;
    cost?: string;
  };
  /**
   * What one craft makes, when another recipe consumes it (bolts, bars).
   * Lets the shopping list net out intermediates you craft along the route.
   */
  produces?: {
    name: string;
    qty: number;
    /**
     * What the shopping list does when later steps need more than the route
     * crafts: "craft" (default) expands the extra into this recipe's
     * materials; "buy" lists the extra as the item itself (e.g. leather).
     */
    shortfall?: "craft" | "buy";
  };
  /** Buff / use text, e.g. "Well fed: +20 Stamina". */
  effect?: string;
  note?: string;
}

/** "From skill X to Y, craft N of [recipe]" — one row of the leveling route. */
export interface CraftStep {
  kind: "craft";
  from: number;
  to: number;
  recipeId: string;
  crafts: number;
  note?: string;
  /** Ruleset-specific advice (the spec's per-step Hardcore note). */
  hardcoreNote?: string;
  /** Each alternative replaces the whole step. Excluded from the shopping list. */
  alternatives?: { recipeId: string; crafts: number; note?: string }[];
  /**
   * Further recipes crafted within the same skill range, after the primary one
   * (e.g. "3× Gold Power Core, then 5× Gyrochronatom"). Counted in the
   * shopping list.
   */
  also?: { recipeId: string; crafts: number; note?: string }[];
}

/**
 * A gathering bracket: "from skill X to Y, farm these nodes in these zones."
 * Used by gathering professions; contributes nothing to the shopping list.
 */
export interface GatherStep {
  kind: "gather";
  from: number;
  to: number;
  /** e.g. "Mine Mithril Deposits" */
  what: string;
  /** Node names with minimum skill, for display: "Mithril Deposit (175), …" */
  nodes?: string;
  zones: { name: string; note?: string }[];
  note?: string;
  hardcoreNote?: string;
}

/** A non-craft waypoint: train a rank, buy a book, do a quest. */
export interface MilestoneStep {
  kind: "milestone";
  at: number;
  title: string;
  detail: string;
  /** Hand-in items etc. — these DO count toward the shopping list. */
  materials?: Material[];
  hardcoreNote?: string;
}

export type RouteStep = CraftStep | GatherStep | MilestoneStep;

/** data/<profession>/route.json. */
export interface LevelingRoute {
  professionId: string;
  intro?: string;
  steps: RouteStep[];
}

/** Everything the guide template needs for one profession. */
export interface GuideData {
  profession: ProfessionDetail;
  recipes: Recipe[];
  route: LevelingRoute;
}

export const SKILL_CAP = 300;

export type SkillColor = "orange" | "yellow" | "green" | "gray";

/** Difficulty color of a recipe at a given skill level. */
export function skillColorAt(t: Thresholds, skill: number): SkillColor {
  if (skill >= t.gray) return "gray";
  if (skill >= t.green) return "green";
  if (skill >= t.yellow) return "yellow";
  return "orange";
}
