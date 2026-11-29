# Brihta-ANG (brihta.github.io/anglescina)

Vadnica angleških besed: kartice, kviz, tekma s časom, povezovanje, spomin (`memory.html`).

## Dodajanje besed

Besede so v mapi `besede/`, en nabor = ena datoteka `.txt`. JSON datotek ne urejaj na roke,
ker jih zgradi skripta.

```
Naslov: Unit 6

snowman = snežak
sledge = sani
funny = zabaven / smešen
It is snowing. = Sneži.
```

- Vrstica: `angleško = slovensko` (s presledkoma okoli `=`). `#` je komentar.
- Več pravilnih prevodov iste besede daj v ENO vrstico, ločene z ` / `. Če je ista beseda
  v dveh vrsticah, lahko kviz pravilni odgovor ponudi kot napačnega (skripta to javi).
- Enake slovenske besede z različnim pomenom loči v oklepaju: `wing = krilo (ptičje)`.
- Nov nabor: nova datoteka, npr. `besede/unit6.txt` (ime z malimi črkami, brez presledkov).
  V meniju se pojavi sam in gre v »Vse enote«. Neobvezne glave: `Vrstni red: 0` (prej v meniju),
  `Vse enote: ne`.
- Besede, fraze in povedi aplikacija loči sama (pika, klicaj ali vprašaj na koncu pomeni poved).

Nato:

```
python3 orodja/besede.py --preveri   # samo preveri
python3 orodja/besede.py             # zgradi <id>.json in nabori.json
```

in commit + push na `main`. Stran se osveži v 1 do 2 minutah.

## Prijava in napredek (od 29. 11. 2026)

- Prijava je z Brihta računom (isti kot na Šoli in v Brihta-MAT, 4 živali). Ker so vse strani na
  brihta.github.io, je kdor je prijavljen na Šoli, prijavljen tudi tukaj. Koda: `racun.js`.
- Brez prijave učenec vadi kot gost (vse ostane na napravi). Gostovo stanje se ob prijavi odloži
  in ob odjavi vrne, da se otroci na skupni napravi ne pomešajo.
- Prijavljenemu se točke, niz dni, dosežki in statistika besed shranijo v Supabase
  (`supabase_anglescina.sql`: tabeli `ang_stanje`, `ang_dnevi`). Pri dveh napravah zmaga večja vrednost.
- Učitelj (prijava kot na Šoli) v meniju računa vidi pregled razreda: vaja ta teden, točnost po enotah,
  najtežje besede. Imena učencev so samo v bazi, nikoli v repozitoriju.
