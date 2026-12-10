# Data schemas

All guide content lives in JSON under `data/` — templates never hardcode
profession content. TypeScript definitions: [src/lib/types.ts](src/lib/types.ts).

## `data/professions.json` — the profession registry

Every Classic-era profession, guided or not. Drives the home grid and the
profession index; professions without a guide render as "coming soon".

```json
{ "id": "cooking", "name": "Cooking", "type": "secondary",
  "summary": "One-liner shown on the card." }
```

- `type`: `"gathering" | "crafting" | "secondary"`.

## `data/<id>/profession.json` — guide metadata

```json
{
  "id": "cooking", "name": "Cooking", "type": "secondary",
  "overview": ["Paragraph 1…", "Paragraph 2…"],
  "foreverNotes": ["What WoW: Forever changed, one bullet each"],
  "tiers": [
    { "rank": "Apprentice", "skillRange": [1, 75], "unlock": "How to unlock this rank." }
  ],
  "trainers": {
    "alliance": [{ "name": "Stephen Ryback", "location": "Stormwind City" }],
    "horde":    [{ "name": "Zamja", "location": "Orgrimmar" }]
  }
}
```

- Classic tiers: Apprentice 1–75, Journeyman 75–150, Expert 150–225, Artisan 225–300.

## `data/<id>/recipes.json` — recipes

```json
{
  "id": "roast-raptor",
  "name": "Roast Raptor",
  "newInForever": false,
  "verified": true,
  "skillLearned": 175,
  "thresholds": { "orange": 175, "yellow": 205, "green": 220, "gray": 235 },
  "materials": [
    { "name": "Raptor Flesh", "qty": 1, "note": "drops from raptors" },
    { "name": "Hot Spices",   "qty": 1, "note": "vendor-sold" }
  ],
  "source": { "kind": "vendor", "detail": "Keena, Arathi Highlands", "cost": "50s" },
  "effect": "Well fed: +…(optional buff text)",
  "note": "Optional free text."
}
```

- `newInForever` — `true` renders the badge and makes the recipe show up in the
  guide's "Notable Forever-new recipes" section; it's a plain data field, so it
  is filterable anywhere (`recipes.filter(r => r.newInForever)`).
- `verified: false` — any field not yet checked in game on Forever 1.60. Renders
  an "Unverified" badge. **Never guess silently: mark it.**
- `thresholds` — skill levels where the difficulty color changes
  (`orange` = first craftable = `skillLearned`; `gray` = no more skill-ups).
  Omit the whole object when undocumented.
- `materials: []` is allowed only with `verified: false` (enforced by tests).
- `produces` — optional `{ "name": "Bolt of Linen Cloth", "qty": 1 }`: what one craft
  makes, for intermediates other recipes consume (bolts, bars). The shopping list
  subtracts what the route's own craft steps produce and expands any shortfall into
  this recipe's materials. Add `"shortfall": "buy"` when the extra should be listed as
  the item itself instead (e.g. Light Leather — you buy or skin it, you don't craft it
  from scraps).
- `source.kind`: `"trainer" | "vendor" | "world-drop" | "dungeon-boss" | "quest"`.

## `data/<id>/route.json` — leveling route

Ordered steps; three kinds: `craft`, `gather` (for gathering professions),
and `milestone`.

```json
{
  "professionId": "cooking",
  "intro": "Optional paragraph above the table.",
  "steps": [
    {
      "kind": "craft", "from": 175, "to": 225,
      "recipeId": "roast-raptor", "crafts": 55,
      "note": "Optional.",
      "hardcoreNote": "Optional per-step Hardcore advice.",
      "alternatives": [
        { "recipeId": "mithril-head-trout", "crafts": 55, "note": "Optional." }
      ],
      "also": [
        { "recipeId": "another-recipe", "crafts": 5, "note": "Optional." }
      ]
    },
    {
      "kind": "gather", "from": 138, "to": 155,
      "what": "Mine Iron Deposits",
      "nodes": "Iron Deposit (125), Gold Vein (155)",
      "zones": [
        { "name": "Thousand Needles", "note": "safest around level 30" },
        { "name": "Desolace" }
      ],
      "note": "Optional.",
      "hardcoreNote": "Optional."
    },
    {
      "kind": "milestone", "at": 225,
      "title": "Complete Clamlette Surprise (Artisan Cooking)",
      "detail": "What to do and where.",
      "materials": [{ "name": "Giant Egg", "qty": 12 }],
      "hardcoreNote": "Optional."
    }
  ]
}
```

Rules (enforced by `npm test`):

- Craft and gather steps must be contiguous: each `from` equals the previous
  step's `to`, starting at 1 and ending at 300.
- A gather step contributes nothing to the shopping list (you farm the nodes)
  and must name at least one zone.
- `recipeId` (and every alternative's) must exist in `recipes.json`, be learnable
  at or below `from`, and not be gray before `to`.
- An **alternative replaces its whole step** and is excluded from the shopping list.
- `also` lists further recipes crafted in the same range after the primary one
  ("3× Gold Power Core, then 5× Gyrochronatom"). They **are** on the shopping list,
  and the primary's crafts plus all `also` crafts must cover `to − from`.
- Milestone `materials` (quest hand-ins) **are** added to the shopping list.

## The shopping list is computed

`computeShoppingList` ([src/lib/shopping.ts](src/lib/shopping.ts)) sums
`crafts × materials` over craft steps plus milestone hand-ins, then nets out
intermediates the route crafts itself (see `produces`). It is never
written by hand; change the route and the list follows.
