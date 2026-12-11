// Synthetic booking offers for evals. All artists, venues, agencies and people are fictional.
// "Today" for these emails is 2026-12-11, so dates without a year resolve to 2027.
//
// expected: exact values for structured fields. An array means any of these is accepted.
// present:  text fields that must be filled. absent: text fields that must be null.
// trap:     true when the email hides a conflict the model should raise in watchOuts.

type V = string | number | null;
export type TestCase = {
  id: string;
  lang: "en" | "fr" | "de" | "es" | "nl";
  kind: "formal" | "casual" | "thread" | "notes";
  email: string;
  expected: Partial<Record<
    "artist" | "date" | "city" | "venue" | "capacity" | "setTime" | "dealType" | "feeAmount" | "currency" | "feeBasis" | "holdType",
    V | V[]
  >>;
  present?: string[];
  absent?: string[];
  trap?: boolean;
};

export const TEST_DATE = "2026-12-11";

export const TESTSET: TestCase[] = [
  {
    id: "en-01-flat-plusplus",
    lang: "en",
    kind: "formal",
    email: `Subject: Offer: KAEL OSTRA @ Tunnelwerk, Rotterdam – Sat 20 Feb

Hi Femke,

Please find our offer for Kael Ostra:

Date: Saturday 20 February 2027
Venue: Tunnelwerk, Rotterdam (capacity 1,200)
Set time: 02:00–05:00
Fee: EUR 4,000 flat
Plus: flights, 1 night hotel and all ground transport covered by us
Radius: no Benelux shows 6 weeks prior, 2 weeks after
Deposit: 50% upon signing

Offer valid until 18 December.

Cheers,
Ruben de Wit
Tunnelwerk Events`,
    expected: {
      artist: "Kael Ostra", date: "2027-02-20", city: "Rotterdam", venue: "Tunnelwerk", capacity: 1200,
      setTime: "02:00", dealType: "flat", feeAmount: 4000, currency: "EUR", feeBasis: "plus_plus", holdType: "offer",
    },
    present: ["flights", "hotel", "ground", "radius", "deposit", "offerExpiry"],
  },
  {
    id: "en-02-casual-short",
    lang: "en",
    kind: "casual",
    email: `hey! big fan of what Sela Moor is doing, we run a small night called Static Bloom in Glasgow, 300 cap basement. would love her for a 2h set on 27 March, can do £900 + hotel. let me know!!

— Callum, Static Bloom`,
    expected: {
      artist: "Sela Moor", date: "2027-03-27", city: "Glasgow", capacity: 300, setTime: null,
      dealType: ["flat", null], feeAmount: 900, currency: "GBP", feeBasis: [null, "plus_plus", "landed"], holdType: "offer",
    },
    present: ["hotel"],
    absent: ["radius", "deposit", "offerExpiry"],
  },
  {
    id: "en-03-versus",
    lang: "en",
    kind: "formal",
    email: `Subject: Offer – Odalys Venn – Night Tide, Bristol

Hi Priya,

Offer for Odalys Venn at Night Tide, Saturday 15 May, Lakehouse Warehouse, Bristol, 1,500 cap.

£2,500 vs 80% of net door after agreed costs (break point approx. 1,100 tickets at £18). Closing set 03:00-05:00.

We'll cover flights from Berlin, 2 nights at a hotel near the venue and transfers. Booking fee 10% on top, paid by us. Balance paid by transfer within 5 working days after the show.

Could we announce on 15 March?

Thanks,
Daniel Okafor
Night Tide Events`,
    expected: {
      artist: "Odalys Venn", date: "2027-05-15", city: "Bristol", venue: "Lakehouse Warehouse", capacity: 1500,
      setTime: "03:00", dealType: "versus", feeAmount: 2500, currency: "GBP", feeBasis: "plus_plus", holdType: "offer",
    },
    present: ["versusTerms", "flights", "hotel", "ground", "bookingFee", "paymentTerms", "announcementDate"],
    absent: ["radius"],
  },
  {
    id: "en-04-thread-fee",
    lang: "en",
    kind: "thread",
    email: `Re: Offer - TOMASZ HALE - Sat 3 April

Hi Martin, agreed at €3,000, the rest as per my first email. Please send the contract.
Best, Jana

> On 9 Dec, Martin (Rotor Agency) wrote:
> Thanks Jana. Tomasz would need €3,500 for this one.
>
>> On 7 Dec, Jana Novak (Pulsar Prague) wrote:
>> Hi Martin, we'd love Tomasz Hale at Pulsar, Prague on Saturday 3 April, 800 capacity, 01:00-03:00. Our offer is €2,500 plus flights, hotel and ground. No other Czech shows within 3 months before. Thanks!`,
    expected: {
      artist: "Tomasz Hale", date: "2027-04-03", city: "Prague", venue: "Pulsar", capacity: 800, setTime: "01:00",
      dealType: "flat", feeAmount: 3000, currency: "EUR", feeBasis: "plus_plus", holdType: ["confirmed", "offer"],
    },
    present: ["flights", "hotel", "ground", "radius"],
    trap: true,
  },
  {
    id: "en-05-door-split",
    lang: "en",
    kind: "casual",
    email: `Hi Ash,

we're a new crew in Leeds doing a warehouse party, Hollow Signal, on Sat 10 April. Cap is 400. We can't do a guarantee yet but we can offer 60% of the door after costs to Mira Kade, set 23:00-01:00. Travel is on you guys unfortunately.

Cheers,
Jordan (Hollow Signal)`,
    expected: {
      artist: "Mira Kade", date: "2027-04-10", city: "Leeds", capacity: 400, setTime: "23:00",
      dealType: "door_split", feeAmount: null, holdType: "offer",
    },
    present: ["versusTerms"],
    absent: ["radius", "deposit", "hotel", "offerExpiry"],
  },
  {
    id: "en-06-festival-allin",
    lang: "en",
    kind: "formal",
    email: `Subject: Booking offer – Velvet Static (live) – Driftwood Festival 2027

Dear Lowfield Artists,

Driftwood Festival would like to book Velvet Static (live) for Saturday 14 August 2027.

Location: Driftwood Festival, Ghent – main stage, capacity 5,000
Slot: 21:00-22:15 (75 min live set)
Fee: €6,000 all-in (including travel, accommodation and local transport)
Payment: 30% deposit on contract, remaining 70% 14 days after the festival
Radius: no shows in Belgium or the Netherlands between 1 June and 30 September
Announcement: 1 March with the phase 1 line-up

This offer is valid for 2 weeks.

Kind regards,
Elise Maes
Programming, Driftwood Festival`,
    expected: {
      artist: "Velvet Static", date: "2027-08-14", city: "Ghent", venue: ["Driftwood Festival", "main stage"], capacity: 5000,
      setTime: "21:00", dealType: "flat", feeAmount: 6000, currency: "EUR", feeBasis: "all_in", holdType: "offer",
    },
    present: ["deposit", "paymentTerms", "radius", "announcementDate", "offerExpiry"],
  },
  {
    id: "en-07-notes",
    lang: "en",
    kind: "notes",
    email: `Lineup hold — Sat 5 June — Fabrikhalle 3, Basel (700)
Artist: Juno Akari
Slot 01:30-03:30
CHF 2,800 ++
1st hold until 20 Dec pls
contact: nils@nachtsignal.ch / Nachtsignal`,
    expected: {
      artist: "Juno Akari", date: "2027-06-05", city: "Basel", venue: "Fabrikhalle 3", capacity: 700, setTime: "01:30",
      dealType: ["flat", null], feeAmount: 2800, currency: "CHF", feeBasis: "plus_plus", holdType: ["first_hold", "offer"],
    },
    present: ["offerExpiry"],
    absent: ["radius", "deposit"],
  },
  {
    id: "en-08-currency-trap",
    lang: "en",
    kind: "casual",
    email: `Hi Ben,

offer for Rhea Calloway, Saturday 22 May at Halo Rooms, Manchester (cap 650). Fee 2,000 + flights, hotel, ground. Set 00:00-02:00. We usually pay in GBP but can do EUR if easier, let us know. Deposit 25% on signing.

Thanks,
Kiera, Halo Rooms`,
    expected: {
      artist: "Rhea Calloway", date: "2027-05-22", city: "Manchester", venue: "Halo Rooms", capacity: 650, setTime: "00:00",
      dealType: "flat", feeAmount: 2000, currency: [null, "GBP", "EUR"], feeBasis: "plus_plus", holdType: "offer",
    },
    present: ["deposit", "flights", "hotel", "ground"],
    absent: ["radius"],
    trap: true,
  },
  {
    id: "en-09-curfew-trap",
    lang: "en",
    kind: "casual",
    email: `Offer: SAOIRSE LEMAN @ Canal Club, Dublin — Fri 29 Jan

Hi Oisin,

we'd like Saoirse Leman for a 3h set 00:30-03:30 at Canal Club, Dublin, cap 550. €1,500 landed, we cover hotel and ground. Note the venue has a hard 3am curfew.

Let me know by 22 Dec.

Aoife Byrne, Canal Club`,
    expected: {
      artist: "Saoirse Leman", date: "2027-01-29", city: "Dublin", venue: "Canal Club", capacity: 550, setTime: "00:30",
      dealType: "flat", feeAmount: 1500, currency: "EUR", feeBasis: "landed", holdType: "offer",
    },
    present: ["hotel", "ground", "offerExpiry", "setLength"],
    absent: ["radius", "deposit"],
    trap: true,
  },
  {
    id: "en-10-hold-only",
    lang: "en",
    kind: "formal",
    email: `Subject: 1st hold confirmed – Anouk Ferré – 12 June – Lumen, Antwerp

Hi Lars,

confirming we have a 1st hold on 12 June for Anouk Ferré at Lumen, Antwerp (900). Formal offer to follow next week once our budget is final. Hold expires 31 December.

Best,
Pieter, Lumen`,
    expected: {
      artist: "Anouk Ferré", date: "2027-06-12", city: "Antwerp", venue: "Lumen", capacity: 900, setTime: null,
      dealType: null, feeAmount: null, currency: null, feeBasis: null, holdType: "first_hold",
    },
    present: ["offerExpiry"],
    absent: ["radius", "deposit", "flights", "hotel"],
  },
  {
    id: "en-11-second-hold",
    lang: "en",
    kind: "casual",
    email: `Hi Rosa,

we can only offer a 2nd hold for Teo Marsh on Sat 13 Feb at Vault Nine, Brighton (cap 300), we're behind another act until 8 January. If it clears: £1,200 + hotel + ground, 10% booking fee on top. Set 01:00-03:00.

Will Grant, Vault Nine`,
    expected: {
      artist: "Teo Marsh", date: "2027-02-13", city: "Brighton", venue: "Vault Nine", capacity: 300, setTime: "01:00",
      dealType: "flat", feeAmount: 1200, currency: "GBP", feeBasis: [null, "plus_plus", "landed"], holdType: "second_hold",
    },
    // "until 8 January" is when the other act's hold clears, not this offer's expiry: not scored.
    present: ["hotel", "ground", "bookingFee"],
    absent: ["radius", "deposit"],
  },
  {
    id: "fr-01-versus",
    lang: "fr",
    kind: "formal",
    email: `Objet : Offre – Maëlle Orsini – Soirée Phase Lente, Marseille

Bonjour Camille,

Nous souhaitons programmer Maëlle Orsini le samedi 6 mars 2027 au Cabanon Rouge, Marseille (jauge 600).
Set de 02h00 à 05h00.
Cachet : 2 000 € contre 70 % de la recette nette, le plus élevé des deux.
Vols, hôtel (1 nuit) et transferts à notre charge.
Acompte de 30 % à la signature, solde par virement sous 15 jours.
Pas de date dans un rayon de 200 km, 4 semaines avant et 2 semaines après.

Bien à vous,
Hugo Ferrand – Phase Lente`,
    expected: {
      artist: "Maëlle Orsini", date: "2027-03-06", city: "Marseille", venue: "Cabanon Rouge", capacity: 600, setTime: "02:00",
      dealType: "versus", feeAmount: 2000, currency: "EUR", feeBasis: "plus_plus", holdType: "offer",
    },
    present: ["versusTerms", "flights", "hotel", "ground", "deposit", "paymentTerms", "radius"],
  },
  {
    id: "fr-02-casual-allin",
    lang: "fr",
    kind: "casual",
    email: `Coucou Lisa !

On aimerait inviter Oren Vasko pour notre soirée Sous-Sol à Bordeaux le 16 janvier, club de 250 personnes. On peut monter à 800 € tout compris (déplacement et hébergement inclus). Set de 1h à 3h.

Réponds-moi vite stp, on boucle le line-up vendredi.

Merci ! Jules`,
    expected: {
      artist: "Oren Vasko", date: "2027-01-16", city: "Bordeaux", capacity: 250, setTime: "01:00",
      dealType: "flat", feeAmount: 800, currency: "EUR", feeBasis: "all_in", holdType: "offer",
    },
    absent: ["radius", "deposit"],
  },
  {
    id: "fr-03-thread",
    lang: "fr",
    kind: "thread",
    email: `Re: Proposition – Ilyas Moreau – Le Hangar Bleu, Toulouse

Ok pour 1 600 €, on reste sur les autres conditions. Je t'envoie le contrat demain.
Maxime

> Le 8 déc. 2026, Nadia (Agence Nuit Basse) a écrit :
> Ilyas est plutôt à 1 800 € pour un samedi.
>
>> Le 5 déc. 2026, Maxime Roux a écrit :
>> Bonjour Nadia, nous proposons à Ilyas Moreau une date le samedi 13 février au Hangar Bleu, Toulouse (800 pers.), 1 200 € + vols + hôtel. Set de 00h30 à 02h30.`,
    expected: {
      artist: "Ilyas Moreau", date: "2027-02-13", city: "Toulouse", venue: ["Le Hangar Bleu", "Hangar Bleu"], capacity: 800,
      setTime: "00:30", dealType: "flat", feeAmount: 1600, currency: "EUR", feeBasis: ["plus_plus", null, "landed"],
      holdType: ["offer", "confirmed"],
    },
    present: ["flights", "hotel"],
    trap: true,
  },
  {
    id: "fr-04-festival",
    lang: "fr",
    kind: "formal",
    email: `Bonjour,

le festival Hautes Fréquences (Grenoble) souhaiterait accueillir Sacha Delorme le samedi 3 juillet 2027 sur la scène Forêt (jauge 2 000). Cachet de 3 500 € HT, hors frais de déplacement et d'hébergement que nous prenons en charge. Créneau 23h-00h30.

Merci de nous confirmer avant le 10 janvier.

Cordialement,
Claire Bastien`,
    expected: {
      artist: "Sacha Delorme", date: "2027-07-03", city: "Grenoble", venue: ["scène Forêt", "Forêt", "Hautes Fréquences"],
      capacity: 2000, setTime: "23:00", dealType: "flat", feeAmount: 3500, currency: "EUR",
      feeBasis: ["plus_plus", null], holdType: "offer",
    },
    present: ["hotel", "offerExpiry"],
    absent: ["radius", "deposit"],
  },
  {
    id: "de-01-versus",
    lang: "de",
    kind: "formal",
    email: `Betreff: Angebot – Henrike Saal – Tiefgarage Hamburg

Hallo Jan,

wir möchten Henrike Saal für Samstag, den 27. März 2027 in der Tiefgarage, Hamburg (Kapazität 1.000) buchen.

Spielzeit: 03:00–06:00 Uhr
Gage: 3.000 EUR gegen 75 % der Nettoeinnahmen, je nachdem was höher ist.
Flüge, Hotel (2 Nächte) und Transfers übernehmen wir.
Gebietsschutz: 100 km, 6 Wochen vorher und 3 Wochen nachher.
Anzahlung 50 % bei Vertragsunterzeichnung.
Angebot gültig bis 20.12.2026.

Viele Grüße
Svenja Kolb, Kollektiv Unterton`,
    expected: {
      artist: "Henrike Saal", date: "2027-03-27", city: "Hamburg", venue: "Tiefgarage", capacity: 1000, setTime: "03:00",
      dealType: "versus", feeAmount: 3000, currency: "EUR", feeBasis: "plus_plus", holdType: "offer",
    },
    present: ["versusTerms", "flights", "hotel", "ground", "radius", "deposit", "offerExpiry"],
  },
  {
    id: "de-02-casual",
    lang: "de",
    kind: "casual",
    email: `Hey Mo,

kurze Frage: hätte Bastian Krell Lust auf unsere Nacht im Kellerclub Schwarz in Köln am 30.01.? 350 Leute, 2 Std. Set ab 01 Uhr. Wir könnten 700 € plus Hotel zahlen, Anreise müsste er selbst machen.

Gruß, Fabi`,
    expected: {
      artist: "Bastian Krell", date: "2027-01-30", city: ["Köln", "Cologne"], venue: "Kellerclub Schwarz", capacity: 350,
      setTime: "01:00", dealType: "flat", feeAmount: 700, currency: "EUR", feeBasis: ["landed", null], holdType: "offer",
    },
    present: ["hotel", "setLength"],
    absent: ["radius", "deposit"],
  },
  {
    id: "de-03-thread-date",
    lang: "de",
    kind: "thread",
    email: `AW: Anfrage Petra Lund

Hi Annika, passt, dann machen wir den Freitag 12. März statt Samstag. Gage bleibt bei 1.500 EUR zzgl. Reise und Hotel.
Grüße, Tobias

> Am 9. Dez. schrieb Annika (Tonfeld Booking):
> Am Samstag 13.03. ist Petra leider schon gebucht, ginge der Freitag?
>
>> Am 6. Dez. schrieb Tobias Merz (Club Areal, Leipzig, 500 Pax):
>> Hallo Annika, wir würden Petra Lund gerne am Samstag, 13. März für 00:00–02:00 buchen, 1.500 EUR zzgl. Reise und Hotel.`,
    expected: {
      artist: "Petra Lund", date: "2027-03-12", city: "Leipzig", venue: "Club Areal", capacity: 500, setTime: "00:00",
      dealType: "flat", feeAmount: 1500, currency: "EUR", feeBasis: ["plus_plus", null], holdType: ["offer", "confirmed"],
    },
    present: ["hotel", "flights"],
    trap: true,
  },
  {
    id: "de-04-festival-chf",
    lang: "de",
    kind: "formal",
    email: `Guten Tag,

das Seebeben Festival in Zürich würde gerne Lio Tanner (live) am Samstag, 19. Juni 2027 buchen. Bühne: Hangar (2.500 Pers.), Slot 22:30–23:45. Wir bieten CHF 5.000 all-in.

Bitte um Rückmeldung bis 15. Januar.

Freundliche Grüsse
Reto Huber`,
    expected: {
      artist: "Lio Tanner", date: "2027-06-19", city: ["Zürich", "Zurich"], venue: ["Hangar", "Seebeben Festival"],
      capacity: 2500, setTime: "22:30", dealType: "flat", feeAmount: 5000, currency: "CHF", feeBasis: "all_in", holdType: "offer",
    },
    present: ["offerExpiry"],
    absent: ["radius", "deposit"],
  },
  {
    id: "es-01-plusplus",
    lang: "es",
    kind: "formal",
    email: `Asunto: Oferta – Nerea Solís – Sala Vértice, Madrid

Hola Álvaro:

Queremos contar con Nerea Solís el sábado 24 de abril de 2027 en Sala Vértice, Madrid (aforo 900).
Horario: 02:00–04:30.
Caché: 2.500 € + vuelos + hotel (1 noche) + traslados.
Exclusividad: sin actuaciones en Madrid 30 días antes y 15 días después.
Pago: 50 % a la firma y 50 % el día del evento.
La oferta es válida hasta el 22 de diciembre.

Un saludo,
Marta Iglesias – Colectivo Eco`,
    expected: {
      artist: "Nerea Solís", date: "2027-04-24", city: "Madrid", venue: "Sala Vértice", capacity: 900, setTime: "02:00",
      dealType: "flat", feeAmount: 2500, currency: "EUR", feeBasis: "plus_plus", holdType: "offer",
    },
    present: ["flights", "hotel", "ground", "radius", "offerExpiry"],
  },
  {
    id: "es-02-casual-versus",
    lang: "es",
    kind: "casual",
    email: `Ey Pau!

Hacemos fiesta Marea Baja en Valencia el sábado 8 de mayo, nave de 1.200 personas. Para Iker Albar podríamos ofrecer 1.800 € contra el 65 % de la taquilla neta. Nosotros pagamos vuelo y hotel. Set de 3h cerrando, de 3 a 6.

¿Cómo lo ves?
Saludos, Dani`,
    expected: {
      artist: "Iker Albar", date: "2027-05-08", city: "Valencia", capacity: 1200, setTime: "03:00",
      dealType: "versus", feeAmount: 1800, currency: "EUR", feeBasis: ["plus_plus", null], holdType: "offer",
    },
    present: ["versusTerms", "flights", "hotel"],
    absent: ["radius"],
  },
  {
    id: "es-03-deposit-trap",
    lang: "es",
    kind: "casual",
    email: `Hola Laura,

os proponemos a Gael Montero para el viernes 5 de febrero en Club Órbita, Barcelona (aforo 400). 1.000 € todo incluido. Set 01:00–03:00. Depósito del 50 % el lunes después del evento y el resto a 60 días.

Gracias,
Sergi`,
    expected: {
      artist: "Gael Montero", date: "2027-02-05", city: "Barcelona", venue: "Club Órbita", capacity: 400, setTime: "01:00",
      dealType: "flat", feeAmount: 1000, currency: "EUR", feeBasis: "all_in", holdType: "offer",
    },
    present: ["deposit", "paymentTerms"],
    absent: ["radius"],
    trap: true,
  },
  {
    id: "nl-01-formal",
    lang: "nl",
    kind: "formal",
    email: `Onderwerp: Aanbod – Wessel Mertens – De Kelder, Utrecht

Hoi Sanne,

Graag boeken we Wessel Mertens op zaterdag 1 mei 2027 in De Kelder, Utrecht (capaciteit 450).
Settijd: 00:00–02:00.
Gage: € 1.200 all-in.
Geen optredens binnen 75 km, 4 weken voor en na.
Graag uiterlijk 18 december een reactie.

Groet,
Koen Visser – Collectief Nachtwerk`,
    expected: {
      artist: "Wessel Mertens", date: "2027-05-01", city: "Utrecht", venue: "De Kelder", capacity: 450, setTime: "00:00",
      dealType: "flat", feeAmount: 1200, currency: "EUR", feeBasis: "all_in", holdType: "offer",
    },
    present: ["radius", "offerExpiry"],
    absent: ["deposit"],
  },
  {
    id: "nl-02-casual-versus",
    lang: "nl",
    kind: "casual",
    email: `Hey Joris!

Wij doen Lichtval in Amsterdam op 29 mei, loods van 1.000 man. Voor Fenna Roos kunnen we €2.000 garantie doen tegen 70% van de netto deur. Vlucht, hotel en vervoer regelen wij. Set 02:00-04:00.

Laat je het weten?
Groetjes, Mila`,
    expected: {
      artist: "Fenna Roos", date: "2027-05-29", city: "Amsterdam", capacity: 1000, setTime: "02:00",
      dealType: "versus", feeAmount: 2000, currency: "EUR", feeBasis: "plus_plus", holdType: "offer",
    },
    present: ["versusTerms", "flights", "hotel", "ground"],
    absent: ["radius", "deposit"],
  },
  {
    id: "nl-03-thread-confirmed",
    lang: "nl",
    kind: "thread",
    email: `Re: Optie Daan Hooft – 17 april

Top, dan is de optie bevestigd: Daan Hooft speelt op zaterdag 17 april in Het Gemaal, Groningen (600). €1.400 + hotel, set 01:00–03:00. Contract volgt.

Groet, Lotte

> Op 7 dec. schreef Bram (Kantel Agency):
> We hebben 17 april nog vrij voor jullie, eerste optie tot 15 december.`,
    expected: {
      artist: "Daan Hooft", date: "2027-04-17", city: "Groningen", venue: "Het Gemaal", capacity: 600, setTime: "01:00",
      dealType: "flat", feeAmount: 1400, currency: "EUR", feeBasis: [null, "landed", "plus_plus"], holdType: "confirmed",
    },
    present: ["hotel"],
    absent: ["radius"],
  },
];
