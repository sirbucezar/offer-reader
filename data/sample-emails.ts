// Fictional artists, venues, agencies and people. Any resemblance is accidental.
export type SampleEmail = { id: string; title: string; blurb: string; email: string };

export const SAMPLE_EMAILS: SampleEmail[] = [
  {
    id: "leipzig",
    title: "Agency offer · EN",
    blurb: "Versus deal, plus-plus, no radius",
    email: `Subject: Offer – IRMIN VALE – Kesselwerk Nights, Leipzig – Sat 13 March

Hi Jonas,

Hope you're well. We'd love to have Irmin Vale close Kesselwerk Nights on Saturday 13 March.

Venue: Kesselwerk, Leipzig (cap. 900)
Set: 03:00–06:00 closing, 3h
Fee: €3,500 vs 70% of net door after costs, whichever is higher
Travel: flights + hotel + ground on us (2 nights, 1 room), we book flights from AMS
Hospitality: dinner for 2, rider as per tech rider, +4 guest list
Deposit: 50% on contract signature, balance by bank transfer 7 days after the show
Booking fee: 10% paid by promoter on top

We'd like to announce on 1 February with the full lineup. Can you hold the date for us until Friday?

Best,
Mara Lindqvist
Halbtakt Kollektiv
mara@halbtakt-kollektiv.de`,
  },
  {
    id: "lyon",
    title: "Promoter email · FR",
    blurb: "All-in, set runs past curfew",
    email: `Salut Inès,

On organise une soirée Minuit Sec au Bateau Lune à Lyon le vendredi 23 avril et on aimerait beaucoup booker NOCTRA pour un set de 2h, de 01h30 à 03h30. La jauge est de 450 personnes.

On peut proposer 1 800 € all-in (transport et hôtel compris côté artiste). Attention, la mairie nous impose une fermeture à 3h cette saison.

Pas de clause de radius de notre côté, mais on préférerait que l'annonce se fasse en exclusivité début mars.

Guest list +2, repas sur place.
Paiement le soir même en espèces ou virement sous 30 jours, comme vous préférez.

Dis-moi si c'est jouable, on a besoin d'une réponse avant le 15 janvier.

Bises,
Théo Garnier
Collectif Minuit Sec`,
  },
  {
    id: "vienna",
    title: "Forwarded thread · DE/EN",
    blurb: "Fee changed twice, which one counts?",
    email: `---------- Forwarded message ---------
From: Lukas Brenner <lukas@raumzeit-events.at>
Date: Tue, 8 Dec 2026
Subject: Re: Re: Anfrage Lua Dessein – Raumzeit Wien

Hi Sofia,

ok deal, we can go up to 2.200 EUR. Everything else as in my first mail. Set 00:30-02:30 stays.

LG Lukas

> On Mon, 7 Dec 2026, Sofia Reyes (Parallax Booking) wrote:
> Thanks Lukas. For a Saturday in Vienna Lua is at 2.500 EUR plus travel. Could you meet us closer to that?
>
>> On Fri, 4 Dec 2026, Lukas Brenner wrote:
>> Hallo Sofia,
>> wir würden gerne Lua Dessein für Raumzeit am Samstag, 6. Februar buchen. Location: Werk Neun, Wien, Kapazität 600.
>> Angebot: 1.800 EUR zzgl. Flug, Hotel (1 Nacht) und Transfers.
>> Keine Gigs im Umkreis von 150 km, 4 Wochen vorher und 2 Wochen nachher.
>> Bitte bis 18. Dezember bestätigen.`,
  },
];
