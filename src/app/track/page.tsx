import type { Metadata } from "next";
import { Tracker } from "@/components/tracker/Tracker";
import { hasGuide, professions } from "@/lib/data";

export const metadata: Metadata = {
  title: "Profession Tracker",
  description:
    "Track your WoW: Forever characters' profession skill progress, stored locally in your browser.",
};

export default function TrackPage() {
  const list = professions.map((p) => ({ ...p, guided: hasGuide(p.id) }));
  return <Tracker professions={list} />;
}
