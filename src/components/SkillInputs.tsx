"use client";

import { SKILL_CAP } from "@/lib/types";

interface Props {
  fromSkill: number;
  toSkill: number;
  onFromChange: (v: number) => void;
  onToChange: (v: number) => void;
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex-1">
      <span className="mb-1 block text-sm text-slate-400">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={SKILL_CAP}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base focus:border-yellow-500 focus:outline-none"
      />
    </label>
  );
}

export default function SkillInputs({ fromSkill, toSkill, onFromChange, onToChange }: Props) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">Skill</h2>
      <div className="flex gap-3">
        <NumberField label="Current skill" value={fromSkill} onChange={onFromChange} />
        <NumberField label="Target skill" value={toSkill} onChange={onToChange} />
      </div>
    </section>
  );
}
