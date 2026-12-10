import type { Metadata } from "next";
import { ProfessionCard } from "@/components/ProfessionCard";
import { hasGuide, professions } from "@/lib/data";
import type { ProfessionType } from "@/lib/types";

export const metadata: Metadata = {
  title: "Professions",
  description: "All WoW: Forever professions, grouped by type.",
};

const groups: { type: ProfessionType; title: string; blurb: string }[] = [
  { type: "crafting", title: "Crafting", blurb: "Turn materials into gear, consumables, and gold." },
  { type: "gathering", title: "Gathering", blurb: "Collect the raw materials every crafter needs." },
  { type: "secondary", title: "Secondary", blurb: "Free for every character — no profession slot used." },
];

export default function ProfessionsPage() {
  return (
    <div className="space-y-10">
      <h1 className="heading-display text-3xl font-bold text-gold-gradient">Professions</h1>
      {groups.map((g) => (
        <section key={g.type}>
          <h2 className="section-title text-xl font-semibold text-gold-400">{g.title}</h2>
          <p className="-mt-2 mb-4 text-sm text-ink-muted">{g.blurb}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {professions
              .filter((p) => p.type === g.type)
              .map((p) => (
                <ProfessionCard key={p.id} profession={p} guided={hasGuide(p.id)} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
