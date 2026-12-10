# Forever Professions

Profession leveling guides for **World of Warcraft: Forever** (patch 1.60) —
the up-to-date alternative to Classic-era guides that Forever's 600+ new
recipes, new recipe sources, reworked food, and camping system made obsolete.

Static site, no backend, no accounts. All guide content lives in JSON data
files; templates render whatever the data says.

**Phase 1** ships the foundation plus one complete guide: **Cooking** 1–300
(newly relevant in Forever thanks to food XP bonuses). Every other profession
shows as "coming soon".

## Stack

**Next.js (static export) + Tailwind + Vitest.** Chosen because `output: "export"`
produces plain static HTML (semantic markup, zero required client JS — every
component is a server component), typed JSON imports give us schema checking
for free, and the toolchain was already proven in this repo. `npm run build`
emits `out/`, which any static host serves as-is.

## Run it

Requires Node.js 18+.

```
npm install
npm run dev     # dev server at http://localhost:3000
npm run test    # Vitest: data validation + shopping-list math
npm run build   # static export to out/ — host those files anywhere
```

## Project layout

```
data/
  professions.json        all professions (the home-grid registry)
  cooking/
    profession.json       overview, tiers, trainers per faction
    recipes.json          recipes incl. Forever-new flags + verified flags
    route.json            ordered leveling steps 1–300
src/
  lib/                    types, guide registry, shopping-list computation, tests
  components/             server components (route table, shopping list, badges…)
  app/                    pages: home, /professions, /professions/[slug], /about
SCHEMAS.md                the data schemas, documented with examples
```

## Adding a profession guide

Data only — no page or template changes:

1. Create `data/<id>/profession.json`, `recipes.json`, and `route.json`
   (shapes and rules in [SCHEMAS.md](SCHEMAS.md); copy `data/cooking/` as a
   starting point). `<id>` must match an entry in `data/professions.json`.
2. Register it with **one entry** in the `guides` map in
   [src/lib/data.ts](src/lib/data.ts) (three JSON imports + one key).
3. `npm run test` — the suite validates the new files: recipe ids resolve,
   thresholds are ordered, the route is contiguous 1→300, craft steps don't
   outrun their recipe's gray threshold, and empty materials are only allowed
   on entries marked `verified: false`.

The guide page, its "coming soon" card flipping to a link, and the computed
shopping list all follow from the data.

## Data honesty rules

- The shopping list on a guide page is **computed** from the route's steps
  (`src/lib/shopping.ts`), never hand-written.
- Recipes Forever added carry `"newInForever": true` → badged on the page and
  filterable in the data layer.
- Anything not yet confirmed in game on Forever 1.60 carries
  `"verified": false` → rendered with an "Unverified" badge. Mark, don't guess.
  (Currently that covers skill-up color thresholds on Classic-baseline recipes
  — estimated from Classic values and route craft counts — and a few of the
  newest Forever recipes whose sources aren't documented yet.)

## Profession tracker

`/track/` has a sign-in form that creates **local character profiles**
(name, faction, ruleset) and tracks profession skill 1–300 with tier
progress bars. It is browser-only: profiles live in `localStorage`, there
is no server account and no password, and nothing leaves the device. This
is the only page that ships client JavaScript.

## Out of scope for Phase 1

Search, accounts, comments, auction-house price feeds, interactive
calculators, per-ruleset route variants (beyond per-step Hardcore notes), the
remaining profession guides, ads.
