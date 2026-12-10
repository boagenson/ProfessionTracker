import { describe, expect, it } from "vitest";
import { nameOf, parseFaction, parseProfessions, professionIdFromName } from "./bnet";
import { professions } from "./data";

const known = professions.map((p) => p.id);

describe("Battle.net profession parsing", () => {
  it("maps Blizzard profession names to site ids", () => {
    expect(professionIdFromName("Mining")).toBe("mining");
    expect(professionIdFromName("First Aid")).toBe("first-aid");
    for (const p of professions) expect(known).toContain(professionIdFromName(p.name));
  });

  it("reads skill and rank cap from a Forever professions response", () => {
    // Shape observed from the live API (profile-forever-us), trimmed.
    const json = {
      character: { name: "Boagenson", surname: "Barrel", slug: "boagenson-barrel" },
      primaries: [
        {
          profession: { name: "Mining", id: 186 },
          tiers: [{ skill_points: 150, max_skill_points: 225, tier: { name: "Mining" } }],
        },
        {
          profession: { name: "Herbalism", id: 182 },
          tiers: [{ skill_points: 12, max_skill_points: 75 }],
        },
      ],
      secondaries: [
        { profession: { name: "First Aid", id: 129 }, tiers: [{ skill_points: 300, max_skill_points: 300 }] },
        { profession: { name: "Archaeology", id: 794 }, tiers: [{ skill_points: 5, max_skill_points: 75 }] },
      ],
    };
    expect(parseProfessions(json, known)).toEqual({
      mining: { skill: 150, max: 225 },
      herbalism: { skill: 12, max: 75 },
      "first-aid": { skill: 300, max: 300 },
    });
  });

  it("handles flat entries, several tiers, and junk", () => {
    expect(
      parseProfessions(
        {
          primaries: [
            { profession: { name: "Cooking" }, skill_points: 40, max_skill_points: 75 },
            {
              profession: { name: "Fishing" },
              tiers: [
                { skill_points: 20, max_skill_points: 75 },
                { skill_points: 90, max_skill_points: 150 },
              ],
            },
          ],
        },
        known,
      ),
    ).toEqual({ cooking: { skill: 40, max: 75 }, fishing: { skill: 90, max: 150 } });
    expect(parseProfessions(null, known)).toEqual({});
    expect(parseProfessions({ primaries: [{}] }, known)).toEqual({});
  });

  it("reads faction and names", () => {
    expect(parseFaction({ type: "HORDE", name: "Horde" })).toBe("horde");
    expect(parseFaction({ type: "ALLIANCE" })).toBe("alliance");
    expect(parseFaction(undefined)).toBeNull();
    expect(nameOf({ name: "Hardcore" })).toBe("Hardcore");
    expect(nameOf("Normal")).toBe("Normal");
    expect(nameOf(undefined)).toBeNull();
  });
});
