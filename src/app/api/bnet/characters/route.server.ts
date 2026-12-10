import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  apiHost,
  nameOf,
  parseFaction,
  parseProfessions,
  profileNamespace,
  type BnetCharacter,
} from "@/lib/bnet";
import { bnetConfig } from "@/lib/bnet-server";
import { professions } from "@/lib/data";

export const dynamic = "force-dynamic";

interface RawAccountCharacter {
  name?: string;
  surname?: string;
  level?: number;
  faction?: unknown;
  ruleset?: unknown;
  playable_class?: unknown;
  character?: { href?: string };
}

/**
 * Step 3: list the signed-in player's Forever characters with their
 * profession skills. Only the fields the tracker needs are passed on.
 */
export async function GET(request: NextRequest) {
  const config = bnetConfig();
  if (!config) return NextResponse.json({ error: "not-configured" }, { status: 503 });
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({ error: "not-connected" }, { status: 401 });

  const host = apiHost(config.region);
  const namespace = profileNamespace(config.region);
  const get = (path: string) => {
    const u = new URL(path, host);
    u.searchParams.set("namespace", namespace);
    u.searchParams.set("locale", "en_US");
    return fetch(u, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  };

  const accountRes = await get("/profile/user/wow");
  if (accountRes.status === 401 || accountRes.status === 403) {
    const res = NextResponse.json({ error: "not-connected" }, { status: 401 });
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }
  if (!accountRes.ok) {
    return NextResponse.json({ error: "blizzard", status: accountRes.status }, { status: 502 });
  }
  const account = (await accountRes.json()) as {
    wow_accounts?: { characters?: RawAccountCharacter[] }[];
  };
  const raw = (account.wow_accounts ?? []).flatMap((a) => a.characters ?? []);
  const knownIds = professions.map((p) => p.id);

  const characters: BnetCharacter[] = await Promise.all(
    raw
      .filter((c) => c.name && c.surname)
      .map(async (c) => {
        const slug = `${c.name}-${c.surname}`.toLowerCase();
        const profRes = await get(`/profile/wow/character/${encodeURIComponent(slug)}/professions`);
        const available = profRes.ok;
        return {
          slug,
          name: c.name!,
          surname: c.surname!,
          level: c.level ?? 0,
          faction: parseFaction(c.faction),
          ruleset: nameOf(c.ruleset),
          className: nameOf(c.playable_class),
          available,
          professions: available ? parseProfessions(await profRes.json(), knownIds) : {},
        };
      }),
  );
  characters.sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));
  return NextResponse.json({ region: config.region, characters });
}
