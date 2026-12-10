/** Format copper as "1g 23s 45c". Rounds to whole copper. */
export function formatCopper(copper: number): string {
  if (!Number.isFinite(copper)) return "—";
  const total = Math.round(copper);
  const sign = total < 0 ? "-" : "";
  const abs = Math.abs(total);
  const g = Math.floor(abs / 10000);
  const s = Math.floor((abs % 10000) / 100);
  const c = abs % 100;
  const parts: string[] = [];
  if (g > 0) parts.push(`${g}g`);
  if (s > 0) parts.push(`${s}s`);
  if (c > 0 || parts.length === 0) parts.push(`${c}c`);
  return sign + parts.join(" ");
}

/**
 * Parse "1g 2s 3c", "15s", "250c", or a bare number (copper) into copper.
 * Returns null when the input is not parseable. Empty input is the caller's
 * concern (treat as "unset").
 */
export function parseMoney(input: string): number | null {
  const t = input.trim().toLowerCase();
  if (t === "") return null;
  if (/^\d+$/.test(t)) return parseInt(t, 10);
  const m = t.match(/^(?:(\d+)\s*g)?\s*(?:(\d+)\s*s)?\s*(?:(\d+)\s*c)?$/);
  if (!m || (m[1] == null && m[2] == null && m[3] == null)) return null;
  return Number(m[1] ?? 0) * 10000 + Number(m[2] ?? 0) * 100 + Number(m[3] ?? 0);
}
