/**
 * What's missing: a fixed checklist, not a model guess.
 * Predictable, explainable, and it knows that an all-in fee doesn't need a hotel line.
 */
import type { FieldKey } from "./schema";

export type MissingItem = { key: FieldKey; level: "key" | "nice"; label: string; ask: string };

type Memo = Partial<Record<FieldKey, { value?: unknown } | undefined>>;

const CHECKS: (MissingItem & { when?: (m: Memo) => boolean })[] = [
  { key: "date", level: "key", label: "Show date", ask: "the exact show date" },
  { key: "setTime", level: "key", label: "Set time", ask: "the set time" },
  { key: "dealType", level: "key", label: "Deal type", ask: "whether this is a flat guarantee or a versus deal" },
  { key: "feeAmount", level: "key", label: "Fee", ask: "the fee / guarantee" },
  { key: "currency", level: "key", label: "Currency", ask: "the currency of the fee", when: (m) => has(m, "feeAmount") },
  {
    key: "feeBasis",
    level: "key",
    label: "All-in or plus-plus",
    ask: "whether the fee is all-in or plus travel, hotel and ground",
  },
  {
    key: "versusTerms",
    level: "key",
    label: "Versus terms",
    ask: "the percentage and break point of the versus",
    when: (m) => val(m, "dealType") === "versus" || val(m, "dealType") === "door_split",
  },
  {
    key: "flights",
    level: "key",
    label: "Flights",
    ask: "who books and pays the flights",
    when: (m) => val(m, "feeBasis") !== "all_in" && val(m, "feeBasis") !== "landed",
  },
  {
    key: "hotel",
    level: "key",
    label: "Hotel",
    ask: "hotel details (who pays, how many nights and rooms)",
    when: (m) => val(m, "feeBasis") !== "all_in",
  },
  { key: "radius", level: "key", label: "Radius clause", ask: "the radius clause you need (distance and time window)" },
  { key: "offerExpiry", level: "key", label: "Offer / hold expiry", ask: "until when the offer or hold is valid" },
  { key: "setLength", level: "nice", label: "Set length", ask: "the set length" },
  {
    key: "ground",
    level: "nice",
    label: "Ground transport",
    ask: "ground transport between airport, hotel and venue",
    when: (m) => val(m, "feeBasis") !== "all_in",
  },
  { key: "deposit", level: "nice", label: "Deposit", ask: "the deposit and when it's due" },
  { key: "paymentTerms", level: "nice", label: "Payment terms", ask: "how and when the balance is paid" },
  { key: "announcementDate", level: "nice", label: "Announcement date", ask: "when the show can be announced" },
  { key: "hospitality", level: "nice", label: "Hospitality", ask: "hospitality (guest list, dinner, drinks)" },
  { key: "capacity", level: "nice", label: "Capacity", ask: "the venue capacity" },
];

function val(m: Memo, k: FieldKey): unknown {
  return m[k]?.value ?? null;
}
function has(m: Memo, k: FieldKey): boolean {
  const v = val(m, k);
  return v !== null && v !== undefined && v !== "";
}

export function findMissing(memo: Memo): MissingItem[] {
  return CHECKS.filter((c) => (c.when ? c.when(memo) : true) && !has(memo, c.key)).map(
    ({ key, level, label, ask }) => ({ key, level, label, ask }),
  );
}
