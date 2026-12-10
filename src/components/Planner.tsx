"use client";

import { useMemo, useState } from "react";
import { getProfessionData, professions } from "@/lib/data";
import { formatCopper } from "@/lib/money";
import { buildContext } from "@/lib/planner/cost";
import { planPath } from "@/lib/planner/path";
import { shoppingList } from "@/lib/planner/shopping";
import { SKILL_CAP } from "@/lib/types";
import { usePrices } from "@/lib/usePrices";
import PlanSteps from "./PlanSteps";
import PriceEditor from "./PriceEditor";
import ProfessionPicker from "./ProfessionPicker";
import ShoppingListView from "./ShoppingListView";
import SkillInputs from "./SkillInputs";

export default function Planner() {
  const [professionId, setProfessionId] = useState("tailoring");
  const [fromSkill, setFromSkill] = useState(1);
  const [toSkill, setToSkill] = useState(SKILL_CAP);
  const [prices, setPrice, pricesLoaded] = usePrices();

  const data = getProfessionData(professionId);
  const profession = professions.find((p) => p.id === professionId);

  const ctx = useMemo(
    () => (data ? buildContext(data.items, data.recipes, prices) : null),
    [data, prices],
  );

  const validRange = fromSkill >= 1 && toSkill <= SKILL_CAP && fromSkill < toSkill;

  const plan = useMemo(() => {
    if (!data || !ctx || !validRange) return null;
    return planPath({ recipes: data.recipes, fromSkill, toSkill, ctx });
  }, [data, ctx, fromSkill, toSkill, validRange]);

  const shopping = useMemo(
    () => (plan && ctx ? shoppingList(plan.steps, ctx) : null),
    [plan, ctx],
  );

  const missingPriceNames = useMemo(() => {
    if (!plan || !ctx) return [];
    const ids = new Set<string>();
    for (const b of plan.blockedRecipes) for (const id of b.missingPriceItemIds) ids.add(id);
    return [...ids].map((id) => ctx.itemsById.get(id)?.name ?? id).sort();
  }, [plan, ctx]);

  const recipesToAcquire = useMemo(() => {
    if (!plan || !ctx) return [];
    return plan.usedRecipeIds
      .map((id) => ctx.recipesById.get(id))
      .filter((r) => r != null && r.learnedFrom.kind !== "trainer");
  }, [plan, ctx]);

  const hasUnverified = data?.recipes.some((r) => !r.verified) ?? false;

  return (
    <main className="mx-auto max-w-xl space-y-6 p-4 pb-16">
      <header className="space-y-1 pt-2">
        <h1 className="text-xl font-bold">WoW Forever Profession Planner</h1>
        <p className="text-sm text-slate-400">
          Cheapest expected path to {SKILL_CAP}. Prices you enter stay in this browser.
        </p>
      </header>

      {hasUnverified && (
        <div className="rounded-lg border border-amber-600/50 bg-amber-950/40 p-3 text-sm text-amber-200">
          ⚠ This profession&apos;s data contains unverified placeholder entries. Check recipes
          marked <span className="font-semibold">unverified</span> in game before trusting the
          plan.
        </div>
      )}

      <ProfessionPicker
        professions={professions}
        selectedId={professionId}
        onSelect={setProfessionId}
      />

      {!data || !profession ? (
        <p className="text-slate-400">This profession is coming soon.</p>
      ) : (
        <>
          <SkillInputs
            fromSkill={fromSkill}
            toSkill={toSkill}
            onFromChange={setFromSkill}
            onToChange={setToSkill}
          />
          {!validRange && (
            <p className="text-sm text-red-400">
              Enter a current skill from 1 to {SKILL_CAP} that is below the target skill.
            </p>
          )}

          {plan && ctx && shopping && (
            <>
              {missingPriceNames.length > 0 && (
                <div className="rounded-lg border border-amber-600/50 bg-amber-950/40 p-3 text-sm text-amber-200">
                  Some recipes are left out because these materials have no price yet:{" "}
                  <span className="font-medium">{missingPriceNames.join(", ")}</span>. Set their
                  prices below to let the planner consider them.
                </div>
              )}
              {plan.hasGaps && (
                <div className="rounded-lg border border-red-600/50 bg-red-950/40 p-3 text-sm text-red-200">
                  The plan has gaps: some skill ranges have no usable recipe. Set missing prices,
                  or the data for this range still needs to be added.
                </div>
              )}

              <section className="rounded-lg border border-slate-800 bg-slate-900 p-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-slate-400">Total expected cost</span>
                  <span className="text-lg font-semibold text-yellow-300">
                    {plan.hasGaps ? "—" : formatCopper(plan.totalExpectedCostCopper)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Expected value over many crafts; your run will vary. Recipe and training costs
                  are not included.
                </p>
              </section>

              {recipesToAcquire.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-base font-semibold">Recipes to get first</h2>
                  <ul className="space-y-1 text-sm">
                    {recipesToAcquire.map(
                      (r) =>
                        r && (
                          <li
                            key={r.id}
                            className="rounded-lg border border-slate-800 bg-slate-900 p-2"
                          >
                            <span className="font-medium">{r.name}</span>{" "}
                            <span className="text-slate-400">
                              — {r.learnedFrom.kind}
                              {r.learnedFrom.detail ? `, ${r.learnedFrom.detail}` : ""}
                              {r.learnedFrom.costCopper != null
                                ? `, ${formatCopper(r.learnedFrom.costCopper)}`
                                : ""}
                            </span>
                          </li>
                        ),
                    )}
                  </ul>
                </section>
              )}

              <PlanSteps steps={plan.steps} ctx={ctx} />
              <ShoppingListView shopping={shopping} ctx={ctx} />
            </>
          )}

          <PriceEditor
            items={data.items}
            prices={prices}
            onSetPrice={setPrice}
            loaded={pricesLoaded}
          />
        </>
      )}

      <footer className="pt-4 text-xs text-slate-600">
        Phase 1 · unofficial fan tool · data entered by hand, verify in game.
      </footer>
    </main>
  );
}
