import Link from "next/link";
import { professionIcons } from "@/lib/icons";
import type { ProfessionSummary } from "@/lib/types";

// Thin top accent so the three profession types read apart at a glance.
const typeAccent: Record<ProfessionSummary["type"], string> = {
  crafting: "via-gold-500/70",
  gathering: "via-skill-green/60",
  secondary: "via-forever-400/60",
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
      <span
        aria-hidden
        className={`absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent ${typeAccent[profession.type]} to-transparent`}
      />
      <div className="flex items-start gap-3">
        <span className="icon-tile" aria-hidden>
          {professionIcons[profession.id] ?? "📜"}
        </span>
        <div className="min-w-0">
          <h3 className="heading-display text-lg font-semibold text-gold-300">
            {profession.name}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{profession.summary}</p>
        </div>
      </div>
      <p className="mt-auto pt-4 text-xs font-semibold uppercase tracking-[0.15em]">
        {guided ? (
          <span className="text-gold-400 transition-colors group-hover:text-gold-300">
            Read the guide{" "}
            <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
          </span>
        ) : (
          <span className="text-ink-muted/50">Coming soon</span>
        )}
      </p>
    </>
  );

  if (!guided) {
    return <div className="panel relative flex flex-col p-5 opacity-60">{body}</div>;
  }
  return (
    <Link
      href={`/professions/${profession.id}/`}
      className="panel panel-hover group relative flex flex-col p-5"
    >
      {body}
    </Link>
  );
}
