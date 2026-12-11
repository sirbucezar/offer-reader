import { describe, expect, it } from "vitest";
import { findMissing } from "../lib/missing";

const f = (value: unknown) => ({ value, quote: "x" });
const keys = (m: Parameters<typeof findMissing>[0]) => findMissing(m).map((x) => x.key);

describe("findMissing", () => {
  it("flags every key term on an empty memo", () => {
    const k = keys({});
    expect(k).toEqual(expect.arrayContaining(["date", "setTime", "dealType", "feeAmount", "feeBasis", "flights", "hotel", "radius", "offerExpiry"]));
  });
  it("does not ask for hotel, flights or ground when the fee is all-in", () => {
    const k = keys({ feeBasis: f("all_in") });
    expect(k).not.toContain("hotel");
    expect(k).not.toContain("flights");
    expect(k).not.toContain("ground");
  });
  it("does not ask for flights when the fee is landed, but still asks for hotel", () => {
    const k = keys({ feeBasis: f("landed") });
    expect(k).not.toContain("flights");
    expect(k).toContain("hotel");
  });
  it("asks for versus terms only on versus or door deals", () => {
    expect(keys({ dealType: f("flat") })).not.toContain("versusTerms");
    expect(keys({ dealType: f("versus") })).toContain("versusTerms");
  });
  it("asks for currency only when there is a fee", () => {
    expect(keys({})).not.toContain("currency");
    expect(keys({ feeAmount: f(2000) })).toContain("currency");
  });
  it("orders key items before nice-to-haves", () => {
    const levels = findMissing({}).map((x) => x.level);
    expect(levels.indexOf("nice")).toBeGreaterThan(levels.lastIndexOf("key"));
  });
});
