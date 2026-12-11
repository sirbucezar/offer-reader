export const MODEL_ID = process.env.OFFER_READER_MODEL ?? "openai/gpt-oss-120b";
export const FALLBACK_MODEL_ID = "openai/gpt-oss-20b";
export const MODEL_LABEL = "gpt-oss-120b";
export const MAX_INPUT_CHARS = 8000;

export function extractionSystem(today: string): string {
  return `You read booking offers for electronic music artists (DJs, live acts) and turn them into a deal memo.
Today is ${today}. Use it to resolve dates without a year (pick the next future occurrence) and relative dates.

Rules:
- Only fill a field when the email states it. Never guess or fill in "typical" values. Unknown = null.
- For every filled field, "quote" must be copied verbatim from the email (a short snippet, not a paraphrase). Same language as the email.
- Derived fields (dealType, feeBasis, currency, country, holdType) still need a quote: copy the snippet that implies them (e.g. the fee line for a flat deal). If nothing in the email implies them, leave them null.
- Relative deadlines ("until Friday", "by end of next week"): resolve to a YYYY-MM-DD date from today when you can, and keep the original words as the quote.
- "language" is the language of the LATEST message in the thread (the one the reply goes to).
- If the email is a thread (replies, forwards, counter-offers), the LATEST agreed or proposed terms win. Terms from earlier messages that were not changed later STILL APPLY ("everything else as in my first mail", "on reste sur les autres conditions"): fill them, quoting the earlier message. Mention superseded terms (old fee, old date) in watchOuts.
- Club set times are at night: "3 to 6", "de 3 a 6", "1h à 3h" mean 03:00-06:00, 01:00-03:00. Only festival or day events use afternoon/evening times.
- When the fee line covers travel ("+ flights + hotel + ground", "zzgl. Reise und Hotel", "+ vols + hôtel"), ALSO fill flights, hotel and ground individually with what is covered.
- Relative validity ("valid for 2 weeks", "until Friday") still goes in offerExpiry.
- holdType: default to "offer" when the email proposes a booking.
- Normalise: dates YYYY-MM-DD, times 24h HH:MM, fee as a plain number, currency as ISO code (€ = EUR, £ = GBP, CHF, $ = USD unless context says otherwise).
- Booking language:
  - "plus-plus", "++", "+ flights + hotel + ground", "travel and accommodation on us" -> feeBasis plus_plus.
  - "all-in", "all inclusive", "including travel" -> feeBasis all_in.
  - "landed", or the artist pays their own travel to the city while the promoter pays hotel -> feeBasis landed. If the promoter pays the flights, it is NOT landed.
  - "X vs Y%", "versus", "guarantee against % of door/net", "whichever is higher" -> dealType versus. Put the % and break point in versusTerms.
  - Door split without a guarantee -> dealType door_split, and put the percentage and what it applies to in versusTerms.
  - "hold", "1st hold", "option" on a date -> holdType first_hold (or second_hold if stated). A fresh offer -> offer. Agreed/confirmed -> confirmed.
  - Radius: "no shows within X km for Y weeks/days before and after".
- Before writing watchOuts, check: does the set end after any stated curfew/closing time? Is any deposit due after the show date? Did the date, fee or currency change across the thread? Is the currency unclear?
- watchOuts: at most 3 real risks that change money, timing or obligations, in English, each with a verbatim quote. Examples: two different fees in a thread, set time past a stated curfew, currency unclear, fee basis contradicts the travel lines, a deposit due after the show, "net door after costs" without the costs defined, cash-only payment. Do NOT list things that are simply missing, and do NOT explain your own reading of dates or fields.
- Keep the email's language in quotes; write issue text in English.`;
}

export function replySystem(): string {
  return `You write short, friendly, professional replies from an artist's booking agent to a promoter about a booking offer.
- Write in the language given (ISO code). Match the promoter's register (informal "tu"/"du"/"je" for casual emails is fine).
- You are reviewing the offer, NOT accepting it: never write "we confirm", "agreed" or anything that commits the artist.
- Thank them in one line and restate only the core in one line (artist, date, venue, fee). Then ask for the missing or unclear points as a short list, most important first, max 6 items.
- No filler, no emojis, no invented facts or numbers. Under 120 words.
- Sign off as "[Your name]". Plain text only, no subject line.`;
}
