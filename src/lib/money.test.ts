import { describe, expect, it } from "vitest";
import { formatCopper, parseMoney } from "./money";

describe("formatCopper", () => {
  it("formats gold, silver and copper", () => {
    expect(formatCopper(12345)).toBe("1g 23s 45c");
    expect(formatCopper(10000)).toBe("1g");
    expect(formatCopper(150)).toBe("1s 50c");
    expect(formatCopper(7)).toBe("7c");
    expect(formatCopper(0)).toBe("0c");
  });
  it("rounds fractional copper", () => {
    expect(formatCopper(99.6)).toBe("1s");
  });
});

describe("parseMoney", () => {
  it("parses combined denominations", () => {
    expect(parseMoney("1g 23s 45c")).toBe(12345);
    expect(parseMoney("15s")).toBe(1500);
    expect(parseMoney("250c")).toBe(250);
    expect(parseMoney("2G 5S")).toBe(20500);
  });
  it("treats a bare number as copper", () => {
    expect(parseMoney("250")).toBe(250);
  });
  it("rejects garbage and empty input", () => {
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("abc")).toBeNull();
    expect(parseMoney("1g2x")).toBeNull();
  });
});
