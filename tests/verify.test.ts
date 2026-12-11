import { describe, expect, it } from "vitest";
import { verifyQuote } from "../lib/verify";

const email = `Fee: €3,500 vs 70% of net door after costs, whichever is higher
Travel: flights + hotel + ground on us (2 nights, 1 room)`;

describe("verifyQuote", () => {
  it("accepts an exact snippet", () => {
    expect(verifyQuote("€3,500 vs 70% of net door", email)).toBe("exact");
  });
  it("ignores case, spacing and typographic quotes/dashes", () => {
    expect(verifyQuote("FLIGHTS  +  hotel + ground  on us", email)).toBe("exact");
    expect(verifyQuote("it’s fine", "it's fine")).toBe("exact");
    expect(verifyQuote("03:00-06:00", "Set: 03:00–06:00 closing")).toBe("exact");
  });
  it("accepts a near match with reordered or trimmed words", () => {
    expect(verifyQuote("flights hotel ground on us, 2 nights", email)).toBe("approx");
  });
  it("rejects a quote that is not in the email", () => {
    expect(verifyQuote("€4,000 all-in", email)).toBe("unverified");
    expect(verifyQuote("radius 150 km, 4 weeks before", email)).toBe("unverified");
  });
  it("rejects empty quotes", () => {
    expect(verifyQuote(null, email)).toBe("unverified");
    expect(verifyQuote("   ", email)).toBe("unverified");
  });
});
