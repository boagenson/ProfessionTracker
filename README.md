# WoW Forever Profession Planner

A static site that finds the cheapest expected path from your current profession
skill to 300 in **World of Warcraft: Forever**: which recipes to craft at each
skill range, how many crafts to expect, and a consolidated shopping list.
No account, no backend — material prices you enter are saved in your browser.

**Phase 1** ships one profession (Tailoring) end to end. All other professions
are stubs ("coming soon").

## Run it

Requires Node.js 18+.

```
npm install
npm run dev        # dev server at http://localhost:3000
npm run test       # Vitest unit tests for the planner
npm run build      # static export to out/ — host those files anywhere
```

## How the planner works

- **Skill-up chance** (assumed Forever mechanic — see *Assumptions*): 100%
  while a recipe is orange, then falling linearly:
  `chance = (grey − skill) / (grey − yellow)`, reaching 0 at grey.
- Each skill point `s → s+1` is independent, so the cheapest path simply picks,
  at every point, the recipe minimising `materialCost / chance`. Consecutive
  points with the same recipe are merged into one step.
- **Rank gates**: "train Journeyman/Expert/Artisan" steps are inserted at
  75 / 150 / 225.
- **Material costs** per unit: your entered price → vendor price → cost to
  craft it (for crafted intermediates, recursively). Recipes whose material
  chain bottoms out in an unpriced item are *excluded* from the plan and
  listed as blocked until you set the price — unknown is never treated as free.
- **Shopping list**: expected crafts are rounded up per step; crafted
  intermediates are netted against what earlier steps already produced
  (chronologically — bolts crafted at 125 can't feed a bag sewn at 90), and any
  deficit is expanded into raw materials plus "also craft" lines. Because the
  shopping list reuses intermediates the plan crafts anyway (and the expected
  cost prices each craft independently), the two totals can differ.
- **Not optimised** (shown only): recipe acquisition costs (vendor patterns,
  drops, Blueprints, campsite recipes) and rank training fees.

## Adding a profession

1. Create `data/<professionId>/items.json` and `data/<professionId>/recipes.json`
   (copy `data/tailoring/` for the shape; types in `src/lib/types.ts`).
2. Register the two files in the registry in `src/lib/data.ts` (one entry).
3. Set `"enabled": true` for the profession in `data/professions.json`.
4. `npm run test` — `src/lib/data.test.ts` validates every enabled
   profession's files (ids resolve, thresholds ordered, crafted items have a
   producing recipe, vendor items have prices).

No planner or UI code changes are needed.

## ⚠ Data status: everything is unverified

Per the project's data rules, **no entry in `data/tailoring/` is real,
verified WoW: Forever data.** The ~20 seeded recipes are structural
placeholders (Classic-era shapes; two are entirely invented to exercise the
Blueprint and campsite learn-sources). Every entry has `"verified": false`.

To verify an entry in game, check **every** field and then set
`"verified": true` and update `sourceNote` with where you checked it:

| Field | What to check in game |
| --- | --- |
| `name` | Exact recipe name (and that it exists at all in Forever) |
| `outputItemId`, `outputQty` | What one craft produces, and how many |
| `materials[].itemId`, `qty` | Full material list and exact quantities |
| `skillRequired` | Skill at which it can first be crafted (orange start) |
| `thresholds.yellow/green/grey` | The three colour transition points |
| `learnedFrom.kind/detail/costCopper` | Trainer / vendor / drop / Blueprint / campsite, from whom, and the learn cost |
| Items: `vendorPriceCopper` | Vendor sell price (threads, dyes, bleach are seeded with Classic-era guesses) |
| Items: `source` | vendor / gathered / crafted / drop |

Also verify the **mechanics assumptions** below — the planner's maths depends
on them.

## Assumptions about Forever's mechanics

1. Skill-up chance is 100% for orange, `(grey − skill)/(grey − yellow)`
   between yellow and grey, 0 at grey+ — and depends only on the recipe and
   current skill.
2. One craft = one skill-up roll regardless of output quantity.
3. Skill cannot pass 75/150/225 without training the next rank; cap is 300.
4. Recipe thresholds are fixed (no modifiers from gear, talents, or campsites).

## Where Phase 2+ hooks in

- More professions: data files only (above).
- Auction-house price feeds: replace/augment the `PriceMap` fed to
  `buildContext` — the planner is pure and doesn't care where prices come from.
- Campsite/Writ planning, gathering routes: new modules beside
  `src/lib/planner/`; `learnedFrom.kind` already distinguishes the sources.
- Accounts/sync: `usePrices` is the only persistence touchpoint.
