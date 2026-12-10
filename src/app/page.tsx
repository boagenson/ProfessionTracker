import Link from "next/link";
import { ProfessionCard } from "@/components/ProfessionCard";
import { hasGuide, professions } from "@/lib/data";
import type { ProfessionType } from "@/lib/types";

const groups: { type: ProfessionType; title: string }[] = [
  { type: "crafting", title: "Crafting" },
  { type: "gathering", title: "Gathering" },
  { type: "secondary", title: "Secondary" },
];

const stats = [
  "600+ new recipes",
  "Cheapest 1–300 routes",
  "Computed shopping lists",
  "Hardcore notes",
];

export default function HomePage() {
  return (
    <div className="space-y-14">
      <section className="pt-10 pb-4 text-center sm:pt-16">
        <p className="rise rise-1 text-xs font-semibold uppercase tracking-[0.25em] text-gold-400/80">
          World of Warcraft: Forever · Patch 1.60
        </p>
        <h1 className="rise rise-2 heading-display title-glow mx-auto mt-4 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
          <span className="text-gold-gradient">Profession guides</span>
          <br />
          <span className="text-parchment">built for Forever</span>
        </h1>
        <p className="rise rise-3 mx-auto mt-5 max-w-2xl text-balance leading-relaxed text-ink-muted">
          Forever rebuilt Classic&apos;s professions — new recipes, dungeon-boss recipe drops,
          food with XP and stat bonuses, and the camping system. Classic-era guides are out of
          date. These aren&apos;t.
        </p>
        <div className="rise rise-4 mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/professions/cooking/" className="btn-gold">
            Cooking guide 1–300 →
          </Link>
          <Link href="/professions/" className="btn-ghost">
            Browse professions
          </Link>
        </div>
        <ul className="rise rise-5 mt-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-xs text-ink-muted">
          {stats.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              {i > 0 && <span className="text-gold-700">✦</span>}
              <span>{s}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="ornament" aria-hidden>❖</div>

      <section>
        <h2 className="section-title text-xl font-semibold text-gold-400">All professions</h2>
        <div className="space-y-8">
          {groups.map((g) => (
            <div key={g.type}>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted">
                {g.title}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {professions
                  .filter((p) => p.type === g.type)
                  .map((p) => (
                    <ProfessionCard key={p.id} profession={p} guided={hasGuide(p.id)} />
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
