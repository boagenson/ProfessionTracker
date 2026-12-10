"use client";

import { formatCopper } from "@/lib/money";
import type { PlannerContext } from "@/lib/planner/cost";
import type { PlanStep } from "@/lib/planner/path";

interface Props {
  steps: PlanStep[];
  ctx: PlannerContext;
}

export function UnverifiedBadge() {
  return (
    <span className="ml-2 inline-block rounded bg-amber-500/20 px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wide text-amber-300">
      unverified
    </span>
  );
}

export default function PlanSteps({ steps, ctx }: Props) {
  if (steps.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">Path</h2>
      <ol className="space-y-2">
        {steps.map((step, i) => {
          if (step.type === "train") {
            return (
              <li
                key={i}
                className="rounded-lg border border-sky-700/60 bg-sky-950/40 p-3 text-sm text-sky-200"
              >
                <span className="font-semibold">{step.atSkill}</span> — visit your trainer and
                learn <span className="font-semibold">{step.rank}</span> before continuing.
              </li>
            );
          }
          if (step.type === "gap") {
            return (
              <li
                key={i}
                className="rounded-lg border border-red-700/60 bg-red-950/40 p-3 text-sm text-red-200"
              >
                <span className="font-semibold">
                  {step.fromSkill} → {step.toSkill}
                </span>{" "}
                — no usable recipe for this range.
              </li>
            );
          }
          const recipe = ctx.recipesById.get(step.recipeId);
          if (!recipe) return null;
          return (
            <li key={i} className="rounded-lg border border-slate-800 bg-slate-900 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-slate-300">
                  {step.fromSkill} → {step.toSkill}
                </span>
                <span className="text-sm text-yellow-300">
                  {formatCopper(step.expectedCostCopper)}
                </span>
              </div>
              <div className="mt-1">
                <span className="font-medium">{recipe.name}</span>
                {!recipe.verified && <UnverifiedBadge />}
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2 text-sm text-slate-400">
                <span>
                  {recipe.materials
                    .map((m) => `${m.qty}× ${ctx.itemsById.get(m.itemId)?.name ?? m.itemId}`)
                    .join(", ")}{" "}
                  per craft
                </span>
                <span className="shrink-0">~{step.expectedCrafts.toFixed(1)} crafts</span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
