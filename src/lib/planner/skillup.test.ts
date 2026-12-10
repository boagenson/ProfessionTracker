import { describe, expect, it } from "vitest";
import { colourAt, expectedCraftsForPoint, skillUpChance } from "./skillup";
import { makeRecipe } from "./fixtures";

const recipe = makeRecipe({
  id: "r",
  skillRequired: 10,
  thresholds: { yellow: 20, green: 30, grey: 40 },
});

describe("colourAt", () => {
  it("is null below the required skill", () => {
    expect(colourAt(recipe, 9)).toBeNull();
  });
  it("walks orange -> yellow -> green -> grey at the boundaries", () => {
    expect(colourAt(recipe, 10)).toBe("orange");
    expect(colourAt(recipe, 19)).toBe("orange");
    expect(colourAt(recipe, 20)).toBe("yellow");
    expect(colourAt(recipe, 29)).toBe("yellow");
    expect(colourAt(recipe, 30)).toBe("green");
    expect(colourAt(recipe, 39)).toBe("green");
    expect(colourAt(recipe, 40)).toBe("grey");
    expect(colourAt(recipe, 300)).toBe("grey");
  });
});

describe("skillUpChance", () => {
  it("is 0 below the required skill", () => {
    expect(skillUpChance(recipe, 9)).toBe(0);
  });
  it("is 1 while orange", () => {
    expect(skillUpChance(recipe, 10)).toBe(1);
    expect(skillUpChance(recipe, 19)).toBe(1);
  });
  it("is 1 exactly at yellow, per the formula (grey - s) / (grey - yellow)", () => {
    expect(skillUpChance(recipe, 20)).toBe(1);
  });
  it("falls linearly between yellow and grey", () => {
    expect(skillUpChance(recipe, 30)).toBeCloseTo(0.5);
    expect(skillUpChance(recipe, 35)).toBeCloseTo(0.25);
  });
  it("is 0 at grey and above", () => {
    expect(skillUpChance(recipe, 40)).toBe(0);
    expect(skillUpChance(recipe, 300)).toBe(0);
  });
});

describe("expectedCraftsForPoint", () => {
  it("is 1 while chance is 1", () => {
    expect(expectedCraftsForPoint(recipe, 15)).toBe(1);
  });
  it("is 1/chance in the falling range", () => {
    expect(expectedCraftsForPoint(recipe, 30)).toBeCloseTo(2);
    expect(expectedCraftsForPoint(recipe, 35)).toBeCloseTo(4);
  });
  it("is Infinity at grey", () => {
    expect(expectedCraftsForPoint(recipe, 40)).toBe(Infinity);
  });
});
