import type { CraftStep, GatherStep, LevelingRoute, Recipe } from "@/lib/types";
import { skillColorAt } from "@/lib/types";
import { SkillDot, skillColorClass } from "./SkillColorText";
import { ForeverBadge, UnverifiedBadge } from "./badges";

function MaterialsCell({ recipe, crafts }: { recipe: Recipe; crafts: number }) {
  if (recipe.materials.length === 0) {
    return <span className="text-ink-muted">not yet documented</span>;
  }
  return (
    <ul className="space-y-0.5">
      {recipe.materials.map((m) => (
        <li key={m.name} className="whitespace-nowrap">
          {m.qty * crafts}× {m.name}
        </li>
      ))}
    </ul>
  );
}

function RecipeLine({
  recipe,
  crafts,
  note,
  atSkill,
}: {
  recipe: Recipe;
  crafts: number;
  note?: string;
  atSkill: number;
}) {
  // Color the recipe name by its difficulty when the step starts — orange/yellow
  // mean guaranteed/likely skill-ups, matching the in-game colors.
  const color = recipe.thresholds ? skillColorAt(recipe.thresholds, atSkill) : null;
  return (
    <div>
      <span className="flex items-center gap-2 font-medium">
        {color && <SkillDot color={color} />}
        <span className={color ? skillColorClass[color] : undefined}>
          {crafts}× {recipe.name}
        </span>
        {recipe.newInForever && <ForeverBadge />}
        {!recipe.verified && <UnverifiedBadge />}
      </span>
      {note && <p className="mt-1 text-xs text-ink-muted">{note}</p>}
    </div>
  );
}

function CraftRow({ step, byId }: { step: CraftStep; byId: Map<string, Recipe> }) {
  const recipe = byId.get(step.recipeId)!;
  const startColor = recipe.thresholds ? skillColorAt(recipe.thresholds, step.from) : null;
  return (
    <tr
      className={`border-t border-night-600 align-top ${
        startColor ? `row-accent-${startColor}` : ""
      }`}
    >
      <td className="px-3 py-3 whitespace-nowrap">
        <span className={`font-semibold ${startColor ? skillColorClass[startColor] : ""}`}>
          {step.from} – {step.to}
        </span>
      </td>
      <td className="px-3 py-3">
        <RecipeLine recipe={recipe} crafts={step.crafts} note={step.note} atSkill={step.from} />
        {step.also?.map((extra) => {
          const extraRecipe = byId.get(extra.recipeId)!;
          return (
            <div key={extra.recipeId} className="mt-2">
              <p className="text-xs uppercase tracking-wider text-ink-muted">then</p>
              <RecipeLine
                recipe={extraRecipe}
                crafts={extra.crafts}
                note={extra.note}
                atSkill={step.from}
              />
            </div>
          );
        })}
        {step.alternatives?.map((alt) => {
          const altRecipe = byId.get(alt.recipeId)!;
          return (
            <div key={alt.recipeId} className="mt-2 border-l-2 border-night-600 pl-2">
              <p className="text-xs uppercase tracking-wider text-ink-muted">or instead</p>
              <RecipeLine recipe={altRecipe} crafts={alt.crafts} note={alt.note} atSkill={step.from} />
            </div>
          );
        })}
        {step.hardcoreNote && (
          <p className="mt-2 text-xs text-skill-orange/80">
            <span className="font-semibold uppercase tracking-wider">Hardcore:</span>{" "}
            {step.hardcoreNote}
          </p>
        )}
      </td>
      <td className="px-3 py-3 text-sm">
        <MaterialsCell recipe={recipe} crafts={step.crafts} />
        {step.also?.map((extra) => (
          <div key={extra.recipeId} className="mt-2">
            <MaterialsCell recipe={byId.get(extra.recipeId)!} crafts={extra.crafts} />
          </div>
        ))}
      </td>
      <td className="px-3 py-3 text-sm text-ink-muted">
        {recipe.source.kind === "trainer" ? "Trainer" : recipe.source.detail ?? recipe.source.kind}
        {recipe.source.cost ? ` (${recipe.source.cost})` : ""}
      </td>
    </tr>
  );
}

function GatherRow({ step, icon }: { step: GatherStep; icon: string }) {
  return (
    <tr className="row-accent-green border-t border-night-600 align-top">
      <td className="px-3 py-3 whitespace-nowrap">
        <span className="font-semibold text-skill-green">
          {step.from} – {step.to}
        </span>
      </td>
      <td className="px-3 py-3">
        <span className="font-medium text-skill-green">{icon} {step.what}</span>
        {step.note && <p className="mt-1 text-xs text-ink-muted">{step.note}</p>}
        {step.hardcoreNote && (
          <p className="mt-2 text-xs text-skill-orange/80">
            <span className="font-semibold uppercase tracking-wider">Hardcore:</span>{" "}
            {step.hardcoreNote}
          </p>
        )}
      </td>
      <td className="px-3 py-3 text-sm text-ink-muted">{step.nodes ?? "—"}</td>
      <td className="px-3 py-3 text-sm">
        <ul className="space-y-1">
          {step.zones.map((z) => (
            <li key={z.name}>
              <span className="text-parchment">{z.name}</span>
              {z.note && <span className="text-ink-muted"> — {z.note}</span>}
            </li>
          ))}
        </ul>
      </td>
    </tr>
  );
}

export function RouteTable({
  route,
  recipes,
  gatherIcon = "⛏",
}: {
  route: LevelingRoute;
  recipes: Recipe[];
  /** Glyph shown on gather rows — the profession's own icon. */
  gatherIcon?: string;
}) {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  return (
    <div className="space-y-4">
      {route.intro && <p className="text-sm text-ink-muted">{route.intro}</p>}
      <div className="panel table-scroll">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wider text-gold-400">
              <th className="px-3 py-2">Skill</th>
              <th className="px-3 py-2">What to do</th>
              <th className="px-3 py-2">Materials · nodes</th>
              <th className="px-3 py-2">Where · source</th>
            </tr>
          </thead>
          <tbody>
            {route.steps.map((step, i) =>
              step.kind === "craft" ? (
                <CraftRow key={i} step={step} byId={byId} />
              ) : step.kind === "gather" ? (
                <GatherRow key={i} step={step} icon={gatherIcon} />
              ) : (
                <tr key={i} className="row-accent-gold border-t border-night-600 bg-gold-500/[0.06] align-top">
                  <td className="px-3 py-3 whitespace-nowrap font-semibold text-gold-400">
                    at {step.at}
                  </td>
                  <td className="px-3 py-3" colSpan={3}>
                    <p className="font-medium text-gold-300">⚑ {step.title}</p>
                    <p className="mt-1 text-sm text-ink-muted">{step.detail}</p>
                    {step.materials && step.materials.length > 0 && (
                      <p className="mt-1 text-sm">
                        Bring:{" "}
                        {step.materials.map((m) => `${m.qty}× ${m.name}`).join(", ")}
                      </p>
                    )}
                    {step.hardcoreNote && (
                      <p className="mt-2 text-xs text-skill-orange/80">
                        <span className="font-semibold uppercase tracking-wider">Hardcore:</span>{" "}
                        {step.hardcoreNote}
                      </p>
                    )}
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-muted">
        <SkillDot color="orange" /> orange = guaranteed skill-up · <SkillDot color="yellow" />{" "}
        yellow / <SkillDot color="green" /> green = falling skill-up chance ·{" "}
        <SkillDot color="gray" /> gray = no skill-ups. Ranges are colored by the recipe&apos;s
        difficulty when the step starts.
      </p>
    </div>
  );
}
