import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "What this site covers, and what it deliberately doesn't.",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <h1 className="heading-display text-3xl font-bold text-gold-gradient">About this site</h1>
      <p>
        <strong className="text-gold-300">Forever Professions covers World of Warcraft: Forever</strong>{" "}
        — Blizzard&apos;s permanent Classic+ game (patch 1.60) — and nothing else. It is{" "}
        <strong>not</strong> a guide for Classic Era, Hardcore Classic Era, Season of Discovery,
        or Retail. Forever added 600+ recipes, new recipe sources (including dungeon bosses),
        reworked crafted food with XP and stat bonuses, and the camping system, so pre-Forever
        profession guides will steer you wrong.
      </p>
      <p>
        Every guide here is built from structured data: leveling routes are ordered craft steps,
        and each guide&apos;s shopping list is computed by summing those steps — never written by
        hand. Recipes added by Forever carry a{" "}
        <span className="badge-forever">New in Forever</span> badge.
      </p>
      <p>
        Where Forever-specific numbers aren&apos;t yet publicly documented — mostly skill-up color
        thresholds and a few of the newest recipes — entries are marked{" "}
        <span className="badge-unverified">Unverified</span> rather than silently guessed. Spot
        something wrong in game? The data files are plain JSON; corrections are easy to apply.
      </p>
      <p>
        Rulesets (Normal, PvP, RP, Hardcore) replaced realms in Forever. Routes are written for
        all rulesets; where the safe play differs on Hardcore, steps carry an explicit Hardcore
        note instead of a separate route.
      </p>
      <p className="text-sm text-ink-muted">
        A fan project. Not affiliated with or endorsed by Blizzard Entertainment. World of
        Warcraft is a trademark of Blizzard Entertainment, Inc.
      </p>
    </article>
  );
}
