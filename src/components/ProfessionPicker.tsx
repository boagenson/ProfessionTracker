"use client";

import type { Profession } from "@/lib/types";

interface Props {
  professions: Profession[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function ProfessionPicker({ professions, selectedId, onSelect }: Props) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">Profession</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {professions.map((p) => {
          const selected = p.id === selectedId;
          return (
            <button
              key={p.id}
              type="button"
              disabled={!p.enabled}
              onClick={() => onSelect(p.id)}
              className={
                "rounded-lg border px-3 py-2 text-left text-sm transition-colors " +
                (selected
                  ? "border-yellow-500 bg-yellow-500/10 font-semibold text-yellow-200"
                  : p.enabled
                    ? "border-slate-700 bg-slate-900 hover:border-slate-500"
                    : "cursor-not-allowed border-slate-800 bg-slate-900/50 text-slate-600")
              }
            >
              <span className="block">{p.name}</span>
              {!p.enabled && <span className="block text-xs text-slate-600">coming soon</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
