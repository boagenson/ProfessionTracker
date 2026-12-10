import { describe, expect, it } from "vitest";
import { getGuide, guideIds } from "./data";
import { parseTrainer } from "./trainers";

describe("trainer rank parsing", () => {
  it("splits the rank out of the location", () => {
    expect(
      parseTrainer({ name: "Rogvar", location: "Stonard, Swamp of Sorrows (Artisan — up to 300)" }),
    ).toEqual({ name: "Rogvar", location: "Stonard, Swamp of Sorrows", rank: "Artisan" });
    expect(parseTrainer({ name: "X", location: "Dalaran (up to Expert)" })).toEqual({
      name: "X",
      location: "Dalaran",
      rank: "Expert",
    });
    expect(parseTrainer({ name: "X", location: "Shen'dralas (Apprentice to Expert)" }).rank).toBe(
      "Expert",
    );
  });

  it("keeps every other remark", () => {
    expect(
      parseTrainer({
        name: "Jaxin Chong",
        location: "Booty Bay (Journeyman — up to 150; both factions)",
      }),
    ).toEqual({ name: "Jaxin Chong", location: "Booty Bay (both factions)", rank: "Journeyman" });
    expect(parseTrainer({ name: "A", location: "Valanaar (Apprentice — new in Forever)" })).toEqual({
      name: "A",
      location: "Valanaar (new in Forever)",
      rank: "Apprentice",
    });
    expect(
      parseTrainer({ name: "B", location: "Hyjal (up to Expert — only after the Strange Pylons quest chain)" }),
    ).toEqual({ name: "B", location: "Hyjal (only after the Strange Pylons quest chain)", rank: "Expert" });
  });

  it("leaves unclear wording alone", () => {
    for (const location of [
      "Felwood (all ranks)",
      "Hammerfall (Artisan, after the Triage quest)",
      "Org (Junior — up to 75 only)",
      "Odd (Expert — up to 200)",
      "Valley of Spirits, Orgrimmar",
      "Brill (new in Forever)",
    ]) {
      expect(parseTrainer({ name: "T", location })).toEqual({ name: "T", location, rank: null });
    }
  });

  it("only ever removes rank wording from real guide data", () => {
    for (const id of guideIds()) {
      const { trainers } = getGuide(id)!.profession;
      for (const t of [...trainers.alliance, ...trainers.horde]) {
        const p = parseTrainer(t);
        expect(p.name).toBe(t.name);
        if (!p.rank) {
          expect(p.location).toBe(t.location);
          continue;
        }
        // The place name is kept verbatim and the rank came from the original text.
        const base = p.location.replace(/ \(.*\)$/, "");
        expect(t.location.startsWith(base), `${id}: ${t.location}`).toBe(true);
        expect(t.location, `${id}: ${t.location}`).toContain(p.rank);
      }
    }
  });
});
