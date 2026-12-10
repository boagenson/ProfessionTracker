import type { Recipe } from "@/lib/types";
import { ForeverBadge, UnverifiedBadge } from "./badges";

const sourceLabel: Record<Recipe["source"]["kind"], string> = {
  trainer: "Trainer",
  vendor: "Vendor",
  "world-drop": "World drop",
  "dungeon-boss": "Dungeon boss",
  quest: "Quest",
};

/** The profession's Forever-added recipes, filtered in the data layer. */
export function ForeverRecipes({
  recipes,
  professionName,
}: {
  recipes: Recipe[];
  professionName: string;
}) {
  const forever = recipes
    .filter((r) => r.newInForever)
    .sort((a, b) => a.skillLearned - b.skillLearned);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {forever.map((r) => (
        <div key={r.id} className="panel panel-hover p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-quality-common">{r.name}</h3>
            <ForeverBadge />
            {!r.verified && <UnverifiedBadge />}
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            {professionName} {r.skillLearned} · {sourceLabel[r.source.kind]}
            {r.source.detail ? ` — ${r.source.detail}` : ""}
          </p>
          {r.materials.length > 0 && (
            <p className="mt-2 text-sm">
              {r.materials.map((m) => `${m.qty}× ${m.name}`).join(", ")}
            </p>
          )}
          {r.effect && <p className="mt-2 text-sm text-skill-green">{r.effect}</p>}
          {r.note && <p className="mt-2 text-xs text-ink-muted">{r.note}</p>}
        </div>
      ))}
    </div>
  );
}
