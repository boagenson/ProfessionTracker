# Forever Professions

Profession leveling guides for **World of Warcraft: Forever** (patch 1.60) —
the up-to-date alternative to Classic-era guides that Forever's 600+ new
recipes, new recipe sources, reworked food, and camping system made obsolete.

No site accounts. All guide content lives in JSON data files; templates
render whatever the data says. It runs as a small Next.js server (needed for
the optional Battle.net connector) or builds to a fully static site.

All twelve professions have a complete 1–300 guide: Alchemy, Blacksmithing,
Enchanting, Engineering, Leatherworking, Tailoring, Herbalism, Mining,
Skinning, Cooking, First Aid, and Fishing.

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
npm run build   # server build (with the Battle.net connector); run with npm start
STATIC_EXPORT=1 npm run build   # static export to out/, no connector — host anywhere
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

### Battle.net connector

On the server build, `/track/` can also import WoW: Forever characters from
Battle.net and sync their profession skills (and each rank's cap). The
imported data is still stored only in the browser; the server keeps nothing
and holds the Battle.net access token in an httpOnly cookie.

Setup:

1. Create an API client at https://develop.battle.net and add the redirect
   URL `http://localhost:3000/api/bnet/callback/` (plus your public URL's
   equivalent if you host it).
2. Put the credentials in `.env.local` (git-ignored):
   ```
   BNET_CLIENT_ID=...
   BNET_CLIENT_SECRET=...
   BNET_REGION=us        # us, eu or tw
   ```
3. Restart the server.

Forever uses the undocumented `profile-forever-{region}` API namespace, and
characters have no realm (slug `{name}-{surname}`). Blizzard only returns a
character once it is level 10+ and has logged out. Routes live in
`src/app/api/bnet/*/route.server.ts`; the `.server.ts` extension keeps them
out of the static export.

## Out of scope for Phase 1

Search, accounts, comments, auction-house price feeds, interactive
calculators, per-ruleset route variants (beyond per-step Hardcore notes), ads.
