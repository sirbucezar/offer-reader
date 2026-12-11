import type { FieldKey } from "./schema";

export const LABELS: Record<FieldKey, string> = {
  artist: "Artist",
  eventName: "Event",
  date: "Date",
  city: "City",
  country: "Country",
  venue: "Venue",
  capacity: "Capacity",
  setTime: "Set time",
  setLength: "Set length",
  billing: "Billing",
  dealType: "Deal type",
  feeAmount: "Fee",
  currency: "Currency",
  feeBasis: "Fee basis",
  versusTerms: "Versus / split",
  bookingFee: "Booking fee",
  deposit: "Deposit",
  paymentTerms: "Payment",
  flights: "Flights",
  hotel: "Hotel",
  ground: "Ground",
  hospitality: "Hospitality",
  radius: "Radius",
  exclusivity: "Exclusivity",
  announcementDate: "Announce",
  holdType: "Status",
  offerExpiry: "Expires",
  promoterName: "Promoter",
  promoterCompany: "Company",
  promoterEmail: "Email",
};

export const GROUPS: { title: string; keys: FieldKey[] }[] = [
  { title: "The show", keys: ["artist", "eventName", "date", "venue", "city", "country", "capacity"] },
  { title: "The set", keys: ["setTime", "setLength", "billing"] },
  {
    title: "The money",
    keys: ["dealType", "feeAmount", "currency", "feeBasis", "versusTerms", "bookingFee", "deposit", "paymentTerms"],
  },
  { title: "Logistics", keys: ["flights", "hotel", "ground", "hospitality"] },
  { title: "Terms", keys: ["holdType", "offerExpiry", "radius", "exclusivity", "announcementDate"] },
  { title: "From", keys: ["promoterName", "promoterCompany", "promoterEmail"] },
];

const ENUM_LABELS: Record<string, string> = {
  flat: "Flat guarantee",
  versus: "Versus",
  door_split: "Door split",
  other: "Other",
  all_in: "All-in",
  landed: "Landed",
  plus_plus: "Plus-plus",
  offer: "Offer",
  first_hold: "1st hold",
  second_hold: "2nd hold",
  confirmed: "Confirmed",
};

export function formatValue(key: FieldKey, value: unknown, currency?: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "string" && ENUM_LABELS[value] && ["dealType", "feeBasis", "holdType"].includes(key)) {
    return ENUM_LABELS[value];
  }
  if (key === "feeAmount" && typeof value === "number") {
    const cur = typeof currency === "string" && /^[A-Z]{3}$/.test(currency) ? currency : undefined;
    try {
      return cur
        ? new Intl.NumberFormat("en-GB", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(value)
        : new Intl.NumberFormat("en-GB").format(value);
    } catch {
      return String(value);
    }
  }
  if (key === "capacity" && typeof value === "number") return new Intl.NumberFormat("en-GB").format(value);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const d = new Date(value + "T12:00:00Z");
    if (!Number.isNaN(d.getTime()))
      return d.toLocaleDateString("en-GB", {
        weekday: key === "date" ? "short" : undefined,
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
  }
  return String(value);
}
