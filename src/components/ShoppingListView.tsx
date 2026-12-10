"use client";

import { formatCopper } from "@/lib/money";
import type { PlannerContext } from "@/lib/planner/cost";
import type { ShoppingResult } from "@/lib/planner/shopping";

interface Props {
  shopping: ShoppingResult;
  ctx: PlannerContext;
}

export default function ShoppingListView({ shopping, ctx }: Props) {
  if (shopping.buy.length === 0 && shopping.extraCrafts.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">Shopping list</h2>
      <div className="rounded-lg border border-slate-800 bg-slate-900">
        <ul className="divide-y divide-slate-800">
          {shopping.buy.map((line) => (
            <li key={line.itemId} className="flex items-baseline justify-between gap-2 p-3 text-sm">
              <span>
                <span className="font-medium">
                  {ctx.itemsById.get(line.itemId)?.name ?? line.itemId}
                </span>{" "}
                <span className="text-slate-400">× {line.qty}</span>
              </span>
              <span className={line.totalCostCopper == null ? "text-amber-400" : "text-slate-300"}>
                {line.totalCostCopper == null ? "set price" : formatCopper(line.totalCostCopper)}
              </span>
            </li>
          ))}
        </ul>
        {shopping.extraCrafts.length > 0 && (
          <div className="border-t border-slate-800 p-3 text-sm text-slate-400">
            <p className="mb-1 font-medium text-slate-300">Also craft for materials:</p>
            <ul className="space-y-0.5">
              {shopping.extraCrafts.map((e) => (
                <li key={e.recipeId}>
                  {e.crafts}× {ctx.recipesById.get(e.recipeId)?.name ?? e.recipeId}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">
              These extra crafts may grant additional skill-ups the plan doesn&apos;t count.
            </p>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-slate-800 p-3">
          <span className="text-sm text-slate-400">Shopping total</span>
          <span className="font-semibold text-yellow-300">
            {shopping.totalCostCopper == null ? "set prices above" : formatCopper(shopping.totalCostCopper)}
          </span>
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Quantities round expected crafts up per step and reuse intermediates crafted along the
        way, so this total can differ from the expected cost above.
      </p>
    </section>
  );
}
