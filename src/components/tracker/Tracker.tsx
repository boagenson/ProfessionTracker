"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { BnetCharacter } from "@/lib/bnet";
import { professionIcons } from "@/lib/icons";
import { SKILL_CAP, type ProfessionSummary } from "@/lib/types";
import {
  BNET_ENABLED,
  BnetImportPanel,
  bnetRedirectMessage,
  useBnet,
  type BnetState,
} from "./BnetConnect";

/**
 * Local profession tracker. "Signing in" creates a character profile in
 * localStorage — there is no site account or password. Characters can also be
 * imported from Battle.net (when the server routes are available); the
 * imported skills are still stored only in this browser.
 */

export interface TrackedProfession extends ProfessionSummary {
  guided: boolean;
}

type Faction = "alliance" | "horde";
const RULESETS = ["Normal", "PvP", "RP", "Hardcore"] as const;
type Ruleset = (typeof RULESETS)[number];

interface Character {
  id: string;
  name: string;
  faction: Faction;
  ruleset: Ruleset;
  /** Profession id -> current skill (1–300). Absent = not learned. */
  skills: Record<string, number>;
  /** Set when the character was imported from Battle.net. */
  bnet?: {
    slug: string;
    level: number;
    /** Profession id -> current rank's skill cap (75/150/225/300). */
    caps: Record<string, number>;
    syncedAt: string;
  };
}

interface Store {
  characters: Character[];
  activeId: string | null;
}

const STORAGE_KEY = "forever-professions.tracker.v1";
const EMPTY: Store = { characters: [], activeId: null };

function loadStore(): Store {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Store;
    if (!Array.isArray(parsed.characters)) return EMPTY;
    return parsed;
  } catch {
    return EMPTY;
  }
}

function saveStore(store: Store) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Private windows / blocked storage: tracking just won't persist.
  }
}

function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `c-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  }
}

const TIER_MARKS = [75, 150, 225];

function rulesetFrom(name: string | null): Ruleset {
  const match = RULESETS.find((r) => r.toLowerCase() === name?.toLowerCase());
  return match ?? "Normal";
}

/**
 * Apply a Battle.net character to the store: update the tracked character
 * with the same slug, or create one. Battle.net skills overwrite the matching
 * professions; professions you track by hand but haven't learned are kept.
 */
function applyBnet(store: Store, c: BnetCharacter): Store {
  const skills: Record<string, number> = {};
  const caps: Record<string, number> = {};
  for (const [id, p] of Object.entries(c.professions)) {
    skills[id] = Math.max(1, Math.min(SKILL_CAP, p.skill));
    caps[id] = p.max;
  }
  const bnet = { slug: c.slug, level: c.level, caps, syncedAt: new Date().toISOString() };
  const existing = store.characters.find((x) => x.bnet?.slug === c.slug);
  if (existing) {
    const updated: Character = {
      ...existing,
      faction: c.faction ?? existing.faction,
      skills: { ...existing.skills, ...skills },
      bnet,
    };
    return {
      characters: store.characters.map((x) => (x.id === existing.id ? updated : x)),
      activeId: existing.id,
    };
  }
  const created: Character = {
    id: newId(),
    name: `${c.name} ${c.surname}`,
    faction: c.faction ?? "alliance",
    ruleset: rulesetFrom(c.ruleset),
    skills,
    bnet,
  };
  return { characters: [...store.characters, created], activeId: created.id };
}

function tierRank(skill: number): string {
  if (skill > 225) return "Artisan";
  if (skill > 150) return "Expert";
  if (skill > 75) return "Journeyman";
  return "Apprentice";
}

export function Tracker({ professions }: { professions: TrackedProfession[] }) {
  const [store, setStore] = useState<Store | null>(null); // null until hydrated
  const bnet = useBnet();
  const [redirectMessage, setRedirectMessage] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    setStore(loadStore());
    // Pick up the status the Battle.net callback redirected back with, then
    // tidy the URL so a refresh doesn't repeat it.
    const params = new URLSearchParams(window.location.search);
    const status = params.get("bnet");
    if (status) {
      setRedirectMessage(bnetRedirectMessage(status));
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const update = (next: Store) => {
    setStore(next);
    saveStore(next);
  };

  if (store === null) {
    // Avoid hydration mismatch: render a stable shell until localStorage is read.
    return <div className="py-24 text-center text-sm text-ink-muted">Loading tracker…</div>;
  }

  const active = store.characters.find((c) => c.id === store.activeId) ?? null;

  if (!active) {
    return (
      <SignIn
        characters={store.characters}
        onPick={(id) => update({ ...store, activeId: id })}
        onCreate={(c) =>
          update({ characters: [...store.characters, c], activeId: c.id })
        }
        bnet={
          BNET_ENABLED ? (
            <BnetImportPanel
              state={bnet.state}
              importedSlugs={
                new Set(store.characters.flatMap((c) => (c.bnet ? [c.bnet.slug] : [])))
              }
              onImport={(c) => {
                setSyncMessage(null);
                update(applyBnet(store, c));
              }}
              onDisconnect={() => void bnet.disconnect()}
              redirectMessage={redirectMessage}
            />
          ) : null
        }
      />
    );
  }

  return (
    <TrackerBoard
      character={active}
      professions={professions}
      bnetState={bnet.state}
      syncMessage={syncMessage}
      onSync={async () => {
        setSyncMessage(null);
        const characters = await bnet.refresh();
        if (!characters) return; // the board shows the reconnect prompt
        const match = characters.find((c) => c.slug === active.bnet?.slug);
        if (!match) {
          setSyncMessage("This character wasn't found on your Battle.net account.");
        } else if (!match.available) {
          setSyncMessage("Blizzard has no profession data for this character yet — log out of it in game first.");
        } else {
          update(applyBnet(store, match));
          setSyncMessage("Synced from Battle.net.");
        }
      }}
      onSignOut={() => update({ ...store, activeId: null })}
      onDelete={() =>
        update({
          characters: store.characters.filter((c) => c.id !== active.id),
          activeId: null,
        })
      }
      onSkill={(professionId, skill) => {
        const skills = { ...active.skills };
        if (skill === null) delete skills[professionId];
        else skills[professionId] = skill;
        update({
          ...store,
          characters: store.characters.map((c) =>
            c.id === active.id ? { ...c, skills } : c,
          ),
        });
      }}
    />
  );
}

/* ---------------------------------- sign in ---------------------------------- */

function SignIn({
  characters,
  onPick,
  onCreate,
  bnet,
}: {
  characters: Character[];
  onPick: (id: string) => void;
  onCreate: (c: Character) => void;
  bnet: React.ReactNode;
}) {
  const [name, setName] = useState("");
  const [faction, setFaction] = useState<Faction>("alliance");
  const [ruleset, setRuleset] = useState<Ruleset>("Normal");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give your character a name.");
      return;
    }
    if (characters.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setError("You already track a character by that name — sign in below.");
      return;
    }
    onCreate({ id: newId(), name: trimmed, faction, ruleset, skills: {} });
  };

  return (
    <div className="mx-auto max-w-md space-y-6 py-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400/80">
          Profession tracker
        </p>
        <h1 className="heading-display title-glow mt-3 text-3xl font-bold text-gold-gradient">
          Sign in to track
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          Create a character profile and record your profession skill as you level. Profiles
          live only in this browser — no site account, no password.
        </p>
      </div>

      {bnet}

      <form onSubmit={submit} className="panel space-y-5 p-6">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-gold-300">
            Character name
          </label>
          <input
            id="name"
            type="text"
            value={name}
            maxLength={24}
            autoComplete="off"
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="e.g. Mallorie"
            className="w-full rounded-lg border border-gold-500/25 bg-night-950/70 px-3 py-2 text-parchment placeholder:text-ink-muted/50 focus:border-gold-500/60 focus:outline-none"
          />
        </div>

        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-gold-300">Faction</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["alliance", "horde"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFaction(f)}
                aria-pressed={faction === f}
                className={`rounded-lg border px-3 py-2 text-sm capitalize transition-colors ${
                  faction === f
                    ? "border-gold-500/70 bg-gold-500/10 text-gold-300"
                    : "border-gold-500/20 text-ink-muted hover:border-gold-500/40"
                }`}
              >
                {f === "alliance" ? "🦁 Alliance" : "🐺 Horde"}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="ruleset" className="mb-1.5 block text-sm font-medium text-gold-300">
            Ruleset
          </label>
          <select
            id="ruleset"
            value={ruleset}
            onChange={(e) => setRuleset(e.target.value as Ruleset)}
            className="w-full rounded-lg border border-gold-500/25 bg-night-950/70 px-3 py-2 text-parchment focus:border-gold-500/60 focus:outline-none"
          >
            {RULESETS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        {error && <p className="text-sm text-skill-orange">{error}</p>}

        <button type="submit" className="btn-gold w-full">
          Start tracking →
        </button>
      </form>

      {characters.length > 0 && (
        <div className="panel p-5">
          <h2 className="heading-display mb-3 text-sm font-semibold uppercase tracking-wider text-gold-400">
            Sign back in
          </h2>
          <ul className="space-y-2">
            {characters.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => onPick(c.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-gold-500/15 px-3 py-2 text-left text-sm transition-colors hover:border-gold-500/45 hover:bg-gold-500/5"
                >
                  <span className="font-medium text-parchment">
                    {c.faction === "alliance" ? "🦁" : "🐺"} {c.name}
                    {c.bnet && (
                      <span className="ml-2 text-xs text-ink-muted">· Battle.net</span>
                    )}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {c.ruleset}
                    {c.ruleset === "Hardcore" ? " ☠" : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------- tracker ---------------------------------- */

function TrackerBoard({
  character,
  professions,
  bnetState,
  syncMessage,
  onSync,
  onSignOut,
  onDelete,
  onSkill,
}: {
  character: Character;
  professions: TrackedProfession[];
  bnetState: BnetState;
  syncMessage: string | null;
  onSync: () => void;
  onSignOut: () => void;
  onDelete: () => void;
  onSkill: (professionId: string, skill: number | null) => void;
}) {
  const tracked = professions.filter((p) => character.skills[p.id] != null);
  const untracked = professions.filter((p) => character.skills[p.id] == null);

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400/80">
            Profession tracker
          </p>
          <h1 className="heading-display mt-1 truncate text-3xl font-bold text-gold-gradient">
            {character.faction === "alliance" ? "🦁" : "🐺"} {character.name}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {character.ruleset} ruleset{character.ruleset === "Hardcore" ? " ☠ — check the route steps' Hardcore notes" : ""} · saved in this browser only
          </p>
          {character.bnet && (
            <p className="mt-1 text-xs text-ink-muted">
              Level {character.bnet.level} · synced from Battle.net{" "}
              {new Date(character.bnet.syncedAt).toLocaleString()}
            </p>
          )}
          {syncMessage && <p className="mt-1 text-xs text-gold-300">{syncMessage}</p>}
          {character.bnet && bnetState.status === "disconnected" && (
            <p className="mt-1 text-xs text-ink-muted">
              Battle.net session expired —{" "}
              <a href="/api/bnet/login/" className="text-gold-400 hover:text-gold-300">
                reconnect
              </a>{" "}
              to sync.
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {BNET_ENABLED && character.bnet && (
            <button
              onClick={onSync}
              disabled={bnetState.status === "loading"}
              className="btn-ghost text-xs disabled:opacity-50"
            >
              {bnetState.status === "loading" ? "Syncing…" : "Sync from Battle.net"}
            </button>
          )}
          <button onClick={onSignOut} className="btn-ghost text-xs">
            Switch character
          </button>
          <button
            onClick={() => {
              if (window.confirm(`Delete ${character.name} and their tracked skills?`)) {
                onDelete();
              }
            }}
            className="btn-ghost text-xs !border-skill-orange/40 !text-skill-orange/80 hover:!border-skill-orange/70"
          >
            Delete
          </button>
        </div>
      </header>

      {tracked.length > 0 && (
        <section>
          <h2 className="section-title text-xl font-semibold text-gold-400">Your professions</h2>
          <div className="space-y-3">
            {tracked.map((p) => (
              <ProfessionRow
                key={p.id}
                profession={p}
                skill={character.skills[p.id]}
                cap={character.bnet?.caps[p.id]}
                onSkill={onSkill}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="section-title text-xl font-semibold text-gold-400">
          {tracked.length > 0 ? "Pick up another" : "Pick your professions"}
        </h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {untracked.map((p) => (
            <button
              key={p.id}
              onClick={() => onSkill(p.id, 1)}
              className="panel panel-hover flex items-center gap-3 p-3 text-left"
            >
              <span className="icon-tile !h-9 !w-9 text-base" aria-hidden>
                {professionIcons[p.id] ?? "📜"}
              </span>
              <span className="text-sm font-medium text-parchment">{p.name}</span>
              <span className="ml-auto text-xs text-gold-400">+ track</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function ProfessionRow({
  profession,
  skill,
  cap,
  onSkill,
}: {
  profession: TrackedProfession;
  skill: number;
  /** Current rank's cap, known for Battle.net-synced characters. */
  cap?: number;
  onSkill: (professionId: string, skill: number | null) => void;
}) {
  const [draft, setDraft] = useState(String(skill));
  const lastSkill = useRef(skill);
  if (lastSkill.current !== skill) {
    lastSkill.current = skill;
    setDraft(String(skill));
  }

  const commit = (value: string) => {
    const n = Math.max(1, Math.min(SKILL_CAP, Math.round(Number(value)) || 1));
    setDraft(String(n));
    if (n !== skill) onSkill(profession.id, n);
  };

  const pct = (skill / SKILL_CAP) * 100;
  const maxed = skill >= SKILL_CAP;

  return (
    <div className="panel p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="icon-tile" aria-hidden>
          {professionIcons[profession.id] ?? "📜"}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h3 className="heading-display font-semibold text-gold-300">{profession.name}</h3>
            <span className="text-xs uppercase tracking-wider text-ink-muted">
              {tierRank(skill)}
            </span>
            {profession.guided && (
              <Link
                href={`/professions/${profession.id}/`}
                className="text-xs font-semibold text-gold-400 hover:text-gold-300"
              >
                Guide →
              </Link>
            )}
          </div>
          {/* Progress toward 300 with tier markers at 75/150/225. */}
          <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-night-700">
            <div
              className={`h-full rounded-full ${
                maxed
                  ? "bg-gradient-to-r from-skill-green/70 to-skill-green"
                  : "bg-gradient-to-r from-gold-700 to-gold-400"
              }`}
              style={{ width: `${pct}%` }}
            />
            {TIER_MARKS.map((m) => (
              <span
                key={m}
                className="absolute top-0 h-full w-px bg-night-950/80"
                style={{ left: `${(m / SKILL_CAP) * 100}%` }}
              />
            ))}
          </div>
          {cap != null && cap < SKILL_CAP && skill >= cap && (
            <p className="mt-1.5 text-xs text-skill-orange">
              At your rank&apos;s cap ({cap}) — train the next rank to keep leveling.
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`skill-${profession.id}`}>
            {profession.name} skill
          </label>
          <input
            id={`skill-${profession.id}`}
            type="number"
            min={1}
            max={SKILL_CAP}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
            }}
            className="w-20 rounded-lg border border-gold-500/25 bg-night-950/70 px-2 py-1.5 text-right text-parchment focus:border-gold-500/60 focus:outline-none"
          />
          <span className={`text-sm ${maxed ? "text-skill-green" : "text-ink-muted"}`}>
            / {SKILL_CAP}
          </span>
          <button
            onClick={() => onSkill(profession.id, null)}
            title={`Stop tracking ${profession.name}`}
            className="ml-1 text-xs text-ink-muted/60 transition-colors hover:text-skill-orange"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
