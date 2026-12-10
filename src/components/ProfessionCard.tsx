import Link from "next/link";
import type { ProfessionSummary } from "@/lib/types";

const typeLabel: Record<ProfessionSummary["type"], string> = {
  crafting: "Crafting",
  gathering: "Gathering",
  secondary: "Secondary",
};

const icons: Record<string, string> = {
  alchemy: "⚗️",
  blacksmithing: "🔨",
  enchanting: "✨",
  engineering: "⚙️",
  leatherworking: "🛡️",
  tailoring: "🧵",
  herbalism: "🌿",
  mining: "⛏️",
  skinning: "🔪",
  cooking: "🍳",
  "first-aid": "🩹",
  fishing: "🎣",
};

export function ProfessionCard({
  profession,
  guided,
}: {
  profession: ProfessionSummary;
  guided: boolean;
}) {
  const body = (
    <>
      <div className="flex items-start gap-3">
        <span className="icon-tile" aria-hidden>
          {icons[profession.id] ?? "📜"}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h3 className="heading-display text-lg font-semibold text-gold-300">
              {profession.name}
            </h3>
            <span className="text-[0.65rem] uppercase tracking-[0.15em] text-ink-muted">
              {typeLabel[profession.type]}
            </span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{profession.summary}</p>
        </div>
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.15em]">
        {guided ? (
          <span className="text-gold-400">Read the guide →</span>
        ) : (
          <span className="text-ink-muted/50">Coming soon</span>
        )}
      </p>
    </>
  );

  if (!guided) {
    return <div className="panel p-5 opacity-60">{body}</div>;
  }
  return (
    <Link href={`/professions/${profession.id}/`} className="panel panel-hover block p-5">
      {body}
    </Link>
  );
}
