/**
 * Battle.net connector — shared types and pure helpers.
 *
 * WoW: Forever characters live in the `profile-forever-{region}` namespace
 * (not documented by Blizzard; confirmed by probing the live API). Character
 * slugs are `{name}-{surname}` — Forever has no realms. A character only
 * appears once it is level 10+ and has logged out at least once.
 */

export const BNET_REGIONS = ["us", "eu", "tw"] as const;
export type BnetRegion = (typeof BNET_REGIONS)[number];

/** What /api/bnet/characters returns per character. No gold, location, etc. */
export interface BnetCharacter {
  /** `{name}-{surname}`, lowercase — stable key for re-syncing. */
  slug: string;
  name: string;
  surname: string;
  level: number;
  faction: "alliance" | "horde" | null;
  /** Ruleset name as Blizzard reports it (e.g. "Normal", "Hardcore"), if any. */
  ruleset: string | null;
  className: string | null;
  /** False when Blizzard has no profession data yet (below 10, not logged out). */
  available: boolean;
  /** Profession id (our ids, e.g. "first-aid") -> skill and current rank cap. */
  professions: Record<string, { skill: number; max: number }>;
}

export const SESSION_COOKIE = "bnet_session";
export const STATE_COOKIE = "bnet_oauth_state";

export function regionFromEnv(value: string | undefined): BnetRegion {
  const r = (value ?? "us").toLowerCase();
  return (BNET_REGIONS as readonly string[]).includes(r) ? (r as BnetRegion) : "us";
}

export function apiHost(region: BnetRegion): string {
  return `https://${region}.api.blizzard.com`;
}

export function profileNamespace(region: BnetRegion): string {
  return `profile-forever-${region}`;
}

/** "First Aid" -> "first-aid". */
export function professionIdFromName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

interface RawTier {
  skill_points?: number;
  max_skill_points?: number;
}
interface RawProfession {
  profession?: { name?: string };
  tiers?: RawTier[];
  skill_points?: number;
  max_skill_points?: number;
}

/**
 * Turn a `/profile/wow/character/{slug}/professions` response into
 * `{ id: { skill, max } }`, keeping only professions the site knows.
 * Forever reports one tier per profession; if there are several, the highest
 * skill wins.
 */
export function parseProfessions(
  json: unknown,
  knownIds: readonly string[],
): Record<string, { skill: number; max: number }> {
  const out: Record<string, { skill: number; max: number }> = {};
  if (!json || typeof json !== "object") return out;
  const body = json as { primaries?: RawProfession[]; secondaries?: RawProfession[] };
  for (const entry of [...(body.primaries ?? []), ...(body.secondaries ?? [])]) {
    const name = entry.profession?.name;
    if (!name) continue;
    const id = professionIdFromName(name);
    if (!knownIds.includes(id)) continue;
    const tiers: RawTier[] = entry.tiers?.length ? entry.tiers : [entry];
    for (const t of tiers) {
      if (typeof t.skill_points !== "number") continue;
      const prev = out[id];
      if (!prev || t.skill_points > prev.skill) {
        out[id] = { skill: t.skill_points, max: t.max_skill_points ?? t.skill_points };
      }
    }
  }
  return out;
}

export function parseFaction(raw: unknown): "alliance" | "horde" | null {
  const type = (raw as { type?: string } | undefined)?.type?.toLowerCase();
  return type === "alliance" || type === "horde" ? type : null;
}

/** Blizzard sends `{ name }` objects (or a bare string) for names. */
export function nameOf(raw: unknown): string | null {
  if (typeof raw === "string") return raw;
  const n = (raw as { name?: unknown } | undefined)?.name;
  return typeof n === "string" ? n : null;
}
