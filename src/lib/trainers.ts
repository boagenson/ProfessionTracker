import type { Trainer } from "./types";

/**
 * Trainer locations often end in a rank parenthetical, e.g.
 * "Stonard, Swamp of Sorrows (Artisan — up to 300)" or
 * "Booty Bay (Journeyman — up to 150; both factions)". parseTrainer pulls the
 * highest rank taught out of that so it can be shown as a badge. Only exact,
 * known wordings are recognised; anything else is left in the location
 * untouched with rank null, so no information is ever lost or guessed.
 */

export const RANK_CAPS = { Apprentice: 75, Journeyman: 150, Expert: 225, Artisan: 300 } as const;
export type Rank = keyof typeof RANK_CAPS;

export interface ParsedTrainer {
  name: string;
  /** Location with the recognised rank wording removed (other remarks kept). */
  location: string;
  /** Highest rank taught, or null when the data doesn't say plainly. */
  rank: Rank | null;
}

const RANK_NAMES = Object.keys(RANK_CAPS) as Rank[];
const isRank = (s: string): s is Rank => (RANK_NAMES as string[]).includes(s);

/** Read the rank from one "; "-separated remark. Returns the rank and any leftover text. */
function readRank(part: string): { rank: Rank; rest: string | null } | null {
  const [head, ...tailParts] = part.split(" — ");
  const tail = tailParts.length ? tailParts.join(" — ") : null;

  let rank: Rank | null = null;
  let m: RegExpExecArray | null;
  if (isRank(head)) rank = head;
  else if ((m = /^up to (\w+)$/.exec(head)) && isRank(m[1])) rank = m[1];
  else if ((m = /^Apprentice to (\w+)$/.exec(head)) && isRank(m[1])) rank = m[1];
  if (!rank) return null;

  // Drop "up to N" only when N is exactly that rank's cap; anything else stays.
  if (tail === `up to ${RANK_CAPS[rank]}`) return { rank, rest: null };
  if (tail && /^up to \d+/.test(tail)) return null;
  return { rank, rest: tail };
}

export function parseTrainer(t: Trainer): ParsedTrainer {
  const unchanged = { name: t.name, location: t.location, rank: null };
  const m = /^(.*?)\s*\(([^()]*)\)$/.exec(t.location);
  if (!m) return unchanged;
  const [, base, inner] = m;
  const [first, ...others] = inner.split("; ");

  const hit = readRank(first);
  if (!hit) return unchanged;
  const remarks = [...(hit.rest ? [hit.rest] : []), ...others];
  const location = remarks.length ? `${base} (${remarks.join("; ")})` : base;
  return { name: t.name, location, rank: hit.rank };
}
