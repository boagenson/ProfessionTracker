import type { SkillColor } from "@/lib/types";

export const skillColorClass: Record<SkillColor, string> = {
  orange: "text-skill-orange",
  yellow: "text-skill-yellow",
  green: "text-skill-green",
  gray: "text-skill-gray",
};

const skillDotClass: Record<SkillColor, string> = {
  orange: "bg-skill-orange",
  yellow: "bg-skill-yellow",
  green: "bg-skill-green",
  gray: "bg-skill-gray",
};

/** A colored dot + label pair matching the in-game difficulty color. */
export function SkillDot({ color, title }: { color: SkillColor; title?: string }) {
  return <span className={`skill-dot ${skillDotClass[color]}`} title={title} aria-hidden />;
}
