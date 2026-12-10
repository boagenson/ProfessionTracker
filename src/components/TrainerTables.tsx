import { parseTrainer, RANK_CAPS, type Rank } from "@/lib/trainers";
import type { ProfessionDetail, Trainer } from "@/lib/types";

const rankStyle: Record<Rank, string> = {
  Apprentice: "border-night-600 text-ink-muted",
  Journeyman: "border-gold-700/60 text-gold-400/80",
  Expert: "border-gold-500/60 text-gold-300",
  Artisan: "border-gold-400 bg-gold-500/10 text-gold-300 shadow-[0_0_12px_-4px_rgba(201,162,39,0.7)]",
};

const factionStyle = {
  Alliance: { crest: "🦁", accent: "from-[#3b6fd1]/25" },
  Horde: { crest: "🐺", accent: "from-[#b3322b]/25" },
} as const;

function FactionTable({
  faction,
  trainers,
}: {
  faction: keyof typeof factionStyle;
  trainers: Trainer[];
}) {
  const style = factionStyle[faction];
  return (
    <div className="panel overflow-hidden">
      <div
        className={`flex items-center gap-2.5 border-b border-gold-500/15 bg-gradient-to-r ${style.accent} to-transparent px-5 py-3`}
      >
        <span aria-hidden>{style.crest}</span>
        <h3 className="heading-display font-semibold text-gold-300">{faction}</h3>
        <span className="ml-auto text-xs text-ink-muted">
          {trainers.length} {trainers.length === 1 ? "trainer" : "trainers"}
        </span>
      </div>
      <ul className="divide-y divide-gold-500/10">
        {trainers.map((t) => {
          const p = parseTrainer(t);
          return (
            <li key={`${t.name}-${t.location}`} className="px-5 py-2.5 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium text-parchment">{p.name}</span>
                {p.rank && (
                  <span
                    className={`shrink-0 rounded-full border px-2 py-px text-[0.62rem] font-semibold uppercase tracking-[0.1em] ${rankStyle[p.rank]}`}
                  >
                    {p.rank} · {RANK_CAPS[p.rank]}
                  </span>
                )}
              </div>
              <p className="mt-0.5 leading-snug text-ink-muted">{p.location}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TrainerTables({ profession }: { profession: ProfessionDetail }) {
  return (
    <div className="grid items-start gap-3 md:grid-cols-2">
      <FactionTable faction="Alliance" trainers={profession.trainers.alliance} />
      <FactionTable faction="Horde" trainers={profession.trainers.horde} />
    </div>
  );
}
