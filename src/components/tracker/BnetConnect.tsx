"use client";

import { useCallback, useEffect, useState } from "react";
import type { BnetCharacter } from "@/lib/bnet";

/** Off in the static export, which has no server routes. */
export const BNET_ENABLED = process.env.NEXT_PUBLIC_BNET_ENABLED === "1";

export const BNET_LOGIN_URL = "/api/bnet/login/";

export type BnetState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "disconnected" }
  | { status: "not-configured" }
  | { status: "error"; message: string }
  | { status: "ready"; characters: BnetCharacter[] };

/** Loads the signed-in player's Forever characters from the server routes. */
export function useBnet() {
  const [state, setState] = useState<BnetState>({ status: "idle" });

  const refresh = useCallback(async (): Promise<BnetCharacter[] | null> => {
    if (!BNET_ENABLED) return null;
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/bnet/characters/", { cache: "no-store" });
      if (res.status === 401) {
        setState({ status: "disconnected" });
        return null;
      }
      if (res.status === 503) {
        setState({ status: "not-configured" });
        return null;
      }
      if (!res.ok) {
        setState({ status: "error", message: `Battle.net returned an error (${res.status}).` });
        return null;
      }
      const body = (await res.json()) as { characters: BnetCharacter[] };
      setState({ status: "ready", characters: body.characters });
      return body.characters;
    } catch {
      setState({ status: "error", message: "Couldn't reach the server." });
      return null;
    }
  }, []);

  const disconnect = useCallback(async () => {
    await fetch("/api/bnet/logout/", { method: "POST" }).catch(() => undefined);
    setState({ status: "disconnected" });
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { state, refresh, disconnect };
}

/** Message for the `?bnet=` status the callback redirects back with. */
export function bnetRedirectMessage(status: string | null): string | null {
  switch (status) {
    case "denied":
      return "Battle.net sign-in was cancelled.";
    case "error":
      return "Battle.net sign-in failed — try again.";
    case "not-configured":
      return "The Battle.net connector isn't set up on this server (missing API credentials).";
    default:
      return null;
  }
}

/** Sign-in screen panel: connect, then import characters. */
export function BnetImportPanel({
  state,
  importedSlugs,
  onImport,
  onDisconnect,
  redirectMessage,
}: {
  state: BnetState;
  importedSlugs: Set<string>;
  onImport: (c: BnetCharacter) => void;
  onDisconnect: () => void;
  redirectMessage: string | null;
}) {
  return (
    <div className="panel space-y-4 p-6">
      <div>
        <h2 className="heading-display text-sm font-semibold uppercase tracking-wider text-gold-400">
          Import from Battle.net
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          Sign in with Battle.net to pull your WoW: Forever characters&apos; profession skills
          automatically. Only skills, level, and faction are read; your login stays with
          Blizzard.
        </p>
      </div>

      {redirectMessage && <p className="text-sm text-skill-orange">{redirectMessage}</p>}

      {(state.status === "idle" || state.status === "loading") && (
        <p className="text-sm text-ink-muted">Checking Battle.net…</p>
      )}

      {state.status === "not-configured" && (
        <p className="text-sm text-ink-muted">
          Not available: this server has no Battle.net API credentials.
        </p>
      )}

      {state.status === "error" && <p className="text-sm text-skill-orange">{state.message}</p>}

      {(state.status === "disconnected" || state.status === "error") && (
        <a href={BNET_LOGIN_URL} className="btn-gold inline-block w-full text-center">
          Connect Battle.net
        </a>
      )}

      {state.status === "ready" && (
        <>
          {state.characters.length === 0 ? (
            <p className="text-sm text-ink-muted">
              No WoW: Forever characters found on this Battle.net account.
            </p>
          ) : (
            <ul className="space-y-2">
              {state.characters.map((c) => {
                const imported = importedSlugs.has(c.slug);
                return (
                  <li
                    key={c.slug}
                    className="flex items-center justify-between gap-3 rounded-lg border border-gold-500/15 px-3 py-2 text-sm"
                  >
                    <span className="min-w-0">
                      <span className="font-medium text-parchment">
                        {c.faction === "horde" ? "🐺" : c.faction === "alliance" ? "🦁" : "⚔"}{" "}
                        {c.name} {c.surname}
                      </span>
                      <span className="ml-2 text-xs text-ink-muted">
                        level {c.level}
                        {c.className ? ` ${c.className}` : ""}
                      </span>
                      {!c.available && (
                        <span className="block text-xs text-ink-muted/80">
                          No profession data yet — Blizzard only shares characters from level
                          10, after you log out.
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      disabled={!c.available}
                      onClick={() => onImport(c)}
                      className="btn-ghost shrink-0 text-xs disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {imported ? "Open" : "Import"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <button
            type="button"
            onClick={onDisconnect}
            className="text-xs text-ink-muted/70 hover:text-skill-orange"
          >
            Disconnect Battle.net
          </button>
        </>
      )}
    </div>
  );
}
