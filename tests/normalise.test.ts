import { describe, expect, it } from "vitest";
import { normaliseMemo } from "../lib/normalise";

describe("normaliseMemo", () => {
  it("rolls a past date with no written year into next year", () => {
    const m = normaliseMemo({ date: { value: "2026-03-12", quote: "Freitag 12. März" } }, "2026-12-11");
    expect(m.date?.value).toBe("2027-03-12");
  });
  it("keeps a past date when the email wrote the year", () => {
    const m = normaliseMemo({ date: { value: "2026-03-12", quote: "12 March 2026" } }, "2026-12-11");
    expect(m.date?.value).toBe("2026-03-12");
  });
  it("gives derived fields the quote of the line they came from", () => {
    const m = normaliseMemo(
      { feeAmount: { value: 1500, quote: "1.500 EUR" }, dealType: { value: "flat", quote: null }, currency: { value: "EUR", quote: null } },
      "2026-12-11",
    );
    expect(m.dealType?.quote).toBe("1.500 EUR");
    expect(m.currency?.quote).toBe("1.500 EUR");
  });
});

describe("normaliseMemo year resolution", () => {
  it("pulls a far-future year back to the next occurrence", () => {
    const m = normaliseMemo({ date: { value: "2032-02-13", quote: "Sat 13 Feb" } }, "2026-12-11");
    expect(m.date?.value).toBe("2027-02-13");
  });
  it("keeps this year's date when it is still ahead", () => {
    const m = normaliseMemo({ date: { value: "2026-12-19", quote: "Saturday 19 December" } }, "2026-12-11");
    expect(m.date?.value).toBe("2026-12-19");
  });
});
