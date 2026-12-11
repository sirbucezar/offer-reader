import { z } from "zod";

/** Every field carries the value and the exact sentence it came from. */
const field = <T extends z.ZodType>(value: T, description: string) =>
  z
    .object({
      value: value.nullable(),
      quote: z
        .string()
        .nullable()
        .describe("Exact, verbatim snippet from the email that states this value. Null if value is null."),
    })
    .describe(description);

const text = (description: string) => field(z.string(), description);

export const dealMemoSchema = z.object({
  language: z.string().describe("ISO 639-1 code of the email's main language, e.g. en, fr, de."),

  // who / where / when
  artist: text("Artist or act being booked."),
  eventName: text("Name of the event or party series."),
  date: field(z.string(), "Show date as YYYY-MM-DD."),
  city: text("City of the show."),
  country: text("Country of the show, in English."),
  venue: text("Venue or club name."),
  capacity: field(z.number(), "Venue capacity as a number."),

  // set
  setTime: text("Set time as HH:MM-HH:MM (24h), or a single start time if only that is given."),
  setLength: text("Set length, e.g. '2h', '3h', 'open to close'."),
  billing: text("Billing or position, e.g. headliner, support, b2b, closing."),

  // money
  dealType: field(
    z.enum(["flat", "versus", "door_split", "other"]),
    "flat = fixed guarantee only; versus = guarantee vs a % of door/net, whichever is higher; door_split = no guarantee, % of door only.",
  ),
  feeAmount: field(z.number(), "Artist fee / guarantee as a number, in the latest agreed terms."),
  currency: text("ISO 4217 currency code of the fee, e.g. EUR, GBP, CHF, USD."),
  feeBasis: field(
    z.enum(["all_in", "landed", "plus_plus"]),
    "all_in = fee covers all travel, hotel and ground; landed = fee includes the artist getting to the city (flights), promoter covers hotel/ground; plus_plus = promoter covers flights, hotel and ground on top of the fee.",
  ),
  versusTerms: text("For versus or door deals: the percentage and what it applies to, plus any break point."),
  bookingFee: text("Agency booking fee / commission and who pays it."),
  deposit: text("Deposit amount or percentage and when it is due."),
  paymentTerms: text("When and how the fee or balance is paid."),

  // logistics
  flights: text("Who books/pays flights and what is included."),
  hotel: text("Hotel: who pays, nights, rooms."),
  ground: text("Ground transport: airport/hotel/venue transfers."),
  hospitality: text("Hospitality / rider: drinks, dinner, guest list, per diems."),

  // terms
  radius: text("Radius clause: distance and time window."),
  exclusivity: text("Exclusivity or announcement restrictions beyond radius."),
  announcementDate: text("When the show / lineup can be announced."),
  holdType: field(
    z.enum(["offer", "first_hold", "second_hold", "confirmed"]),
    "offer = a new offer; first_hold / second_hold = a hold on the date; confirmed = deal agreed.",
  ),
  offerExpiry: text("When the offer or hold expires, as YYYY-MM-DD if a date is given, otherwise the phrase."),

  // contact
  promoterName: text("Name of the promoter or person sending the offer."),
  promoterCompany: text("Promoter's company or collective."),
  promoterEmail: text("Promoter's email address."),

  watchOuts: z
    .array(
      z.object({
        issue: z.string().describe("One short sentence in English: an ambiguity, conflict or risk a booker should check."),
        quote: z.string().nullable().describe("Verbatim snippet the issue is about."),
      }),
    )
    .describe("Ambiguities, conflicts and risks. Empty if none. Do not list simply-missing terms here."),
});

export type DealMemo = z.infer<typeof dealMemoSchema>;
export type FieldKey = Exclude<keyof DealMemo, "language" | "watchOuts">;
export type MemoField = { value: string | number | null; quote: string | null };

export const FIELD_KEYS = Object.keys(dealMemoSchema.shape).filter(
  (k) => k !== "language" && k !== "watchOuts",
) as FieldKey[];
