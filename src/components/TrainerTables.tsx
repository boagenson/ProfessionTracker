import type { ProfessionDetail, Trainer } from "@/lib/types";

function FactionTable({ faction, trainers }: { faction: string; trainers: Trainer[] }) {
  return (
    <div className="panel p-4">
      <h3 className="heading-display mb-2 font-semibold text-gold-300">{faction}</h3>
      <ul className="space-y-1 text-sm">
        {trainers.map((t) => (
          <li key={`${t.name}-${t.location}`} className="flex flex-wrap justify-between gap-x-4">
            <span>{t.name}</span>
            <span className="text-ink-muted">{t.location}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TrainerTables({ profession }: { profession: ProfessionDetail }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <FactionTable faction="Alliance" trainers={profession.trainers.alliance} />
      <FactionTable faction="Horde" trainers={profession.trainers.horde} />
    </div>
  );
}
