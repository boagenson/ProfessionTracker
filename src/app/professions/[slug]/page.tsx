import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForeverRecipes } from "@/components/ForeverRecipes";
import { RouteTable } from "@/components/RouteTable";
import { ShoppingList } from "@/components/ShoppingList";
import { TrainerTables } from "@/components/TrainerTables";
import { getGuide, guideIds } from "@/lib/data";
import { computeShoppingList } from "@/lib/shopping";

/**
 * The profession guide template. One page per entry in the guide registry
 * (src/lib/data.ts) — adding a profession adds its page automatically.
 */

export function generateStaticParams() {
  return guideIds().map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  return {
    title: `${guide.profession.name} Leveling Guide 1–300`,
    description: `Cheapest ${guide.profession.name} 1–300 route for WoW: Forever, with trainers, Forever-new recipes, and a full shopping list.`,
  };
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="section-title text-xl font-semibold text-gold-400">{title}</h2>
      {children}
    </section>
  );
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const { profession, recipes, route } = guide;
  const shopping = computeShoppingList(route, recipes);
  const unverifiedCount = recipes.filter((r) => !r.verified).length;

  return (
    <article className="space-y-12">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400/80">
          WoW: Forever · Patch 1.60 ·{" "}
          {profession.type === "secondary" ? "Secondary profession" : `${profession.type} profession`}
        </p>
        <h1 className="heading-display mt-3 text-3xl font-bold text-gold-gradient sm:text-4xl">
          {profession.name} Leveling Guide 1–300
        </h1>
        <nav className="mt-6 flex flex-wrap gap-2">
          <a href="#overview" className="chip">Overview</a>
          <a href="#trainers" className="chip">Trainers</a>
          <a href="#route" className="chip">Leveling route</a>
          <a href="#forever" className="chip">New in Forever</a>
          <a href="#shopping" className="chip">Shopping list</a>
        </nav>
      </header>

      <Section id="overview" title="Overview">
        <div className="space-y-3">
          {profession.overview.map((p, i) => (
            <p key={i} className="text-parchment/90">{p}</p>
          ))}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {profession.tiers.map((t, i) => (
            <div key={t.rank} className="panel p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="heading-display font-semibold text-gold-300">
                  <span className="mr-2 text-xs text-gold-700">{["I", "II", "III", "IV"][i] ?? ""}</span>
                  {t.rank}
                </h3>
                <span className="text-sm text-gold-400/80">
                  {t.skillRange[0]}–{t.skillRange[1]}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t.unlock}</p>
            </div>
          ))}
        </div>
        <div className="panel mt-6 p-4">
          <h3 className="heading-display font-semibold text-gold-300">
            What Forever changed for {profession.name}
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-parchment/90">
            {profession.foreverNotes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="trainers" title="Trainer locations">
        <TrainerTables profession={profession} />
      </Section>

      <Section id="route" title="Leveling route 1–300">
        <RouteTable route={route} recipes={recipes} />
      </Section>

      <Section id="forever" title={`Notable Forever-new ${profession.name} recipes`}>
        <ForeverRecipes recipes={recipes} />
      </Section>

      <Section id="shopping" title="Total shopping list">
        <p className="mb-4 text-sm text-ink-muted">
          Summed automatically from the route above (primary recipes and quest hand-ins;
          alternatives replace a step, so buy for one or the other).
        </p>
        <ShoppingList lines={shopping} />
      </Section>

      {unverifiedCount > 0 && (
        <p className="text-xs text-ink-muted">
          {unverifiedCount} recipe entr{unverifiedCount === 1 ? "y is" : "ies are"} marked
          unverified: not yet checked in game on Forever 1.60. Numbers on those entries are
          provisional.
        </p>
      )}
    </article>
  );
}
