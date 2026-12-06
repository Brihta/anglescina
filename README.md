# Brihta · Angleščina (brihta.github.io/anglescina)

Vadnica angleških besed za učence od 1. do 9. razreda. Domov → razred → tema → način vadbe:

| Način | Kaj dela |
|---|---|
| 🃏 Kartice | runde po 10 kartic, obrni, poslušaj, »Znam« / »Še vadim«; na koncu »Še 10« ali »Preveri v kvizu« |
| 🎯 Kviz | izberi pravi prevod (SLO → EN ali EN → SLO) |
| 👂 Poslušaj | sliši angleško besedo (britanski glas) in izbere zapis |
| 🖼️ Slike | sliši angleško besedo in klikne pravo izmed 4 slik (za mlajše, brez branja); po odgovoru se pod slikami pokažejo besede. Samo v temah z vsaj 4 besedami s sliko |
| ✍️ Črkuj | napiše angleško besedo; namig doda naslednjo črko |
| 🧩 Spajanje | vse ploščice odkrite, poveži pare |
| 🧠 Spomin | skrite karte, poišči pare (najboljši rezultat ostane na napravi) |
| ⏱️ Tekma | pet ravni (medalje), ura teče |
| 🔁 Moje napake | besede, ki jih je zgrešil; vsak krog težje (izbira → poslušanje → pisanje) |

Kviz, Poslušaj, Slike, Črkuj in Napake so krogi do 10 vprašanj z zvezdicami na koncu.

**Napredek po besedah** (Leitnerjeve škatle, `js/stanje.js`): pravilen odgovor → škatla +1, napačen → 0.
Škatla 3 ali več = »znam«. Napake so besede, ki jih je zgrešil in jih še ne zna; izginejo, ko jih
3-krat zapored ve. Besede z napakami pridejo pogosteje, znane redko. S karticami pride beseda
največ do škatle 2 (»znam« je treba pokazati v kvizu, poslušanju ali črkovanju). Povedi pridejo redkeje.

## Zgradba

```
index.html            glava + <main id="app">
css/app.css           oblika (Nunito, krem ozadje, kot Šola)
js/main.js            zasloni in usmerjanje (#/, #/e/<nabor>, #/e/<nabor>/<način>, #/napake, #/napredek, #/ucitelj)
js/podatki.js         nabori in besede (nabori.json)
js/stanje.js          točke, niz dni, dosežki, škatle besed (localStorage anki_*)
js/izbira.js          izbira besed, napačni odgovori, preverjanje črkovanja
js/dosezki.js         rangi in dosežki
js/racun.js           prijava, shranjevanje v Supabase, klici za učitelja
js/ucitelj.js         pregled razredov
js/zvok.js            zvočni učinki in izgovorjava (en-GB)
js/nacini/*.js        načini (krog.js = kviz, poslušaj, črkuj, napake)
pisave/               Nunito in barvni emojiji (strežemo sami, brez Google Fonts)
```

Brez gradnje: ES moduli, GitHub Pages.

## Dodajanje besed

Besede so v mapi `besede/`, en nabor = ena datoteka `.txt`. JSON datotek ne urejaj na roke,
ker jih zgradi skripta.

```
Naslov: Unit 6: Zima
Emoji: ⛄
Skupina: r5

snowman = snežak
sledge = sani
funny = zabaven / smešen
It is snowing. = Sneži.
```

- Vrstica: `angleško = slovensko` (s presledkoma okoli `=`). `#` je komentar.
- Več pravilnih prevodov iste besede daj v ENO vrstico, ločene z ` / `. Če je ista beseda
  v dveh vrsticah, lahko kviz pravilni odgovor ponudi kot napačnega (skripta to javi).
  Pri črkovanju šteje vsaka oblika (`Mouse / Mice`), oklepaj je neobvezen (`cut (hair)`),
  `To jump` sprejme tudi `jump`.
- Enake slovenske besede z različnim pomenom loči v oklepaju: `wing = krilo (ptičje)`.
- Nov nabor: nova datoteka, npr. `besede/r5-unit6.txt` (ime z malimi črkami, brez presledkov).
  V razredu se pojavi sam in gre v »Vse besede« razreda. Neobvezne glave: `Emoji:` (sličica na
  ploščici), `Vrstni red: 0` (prej), `Vse enote: ne`.
- Vsak nabor spada v skupino (razred) z glavo `Skupina: r5`. Skupine so v `besede/skupine.txt`
  (`id = ime = emoji`, v vrstnem redu na domači strani). Glava je obvezna: skupine »Unit 1 do 5«
  ni več (7. 12. 2026 so njene besede prestavljene v 5. razred, `r5-unit1-*` do `r5-unit5-*`, brez podvojenih).
  Napačni odgovori v kvizu so iz istega razreda; »Vse besede« združi vse teme razreda.
- Na domači strani je pod »Izberi vajo« za razredi še kartica 🧩 Nepravilni glagoli (`glagoli/`, glej `glagoli/README.md`).
- **Ploščice razreda (od 6. 12. 2026, Nino: 46 ploščic v 6. r je bilo preveč):** deli iste teme so ena ploščica
  (»Oblačila 1/2/3« → Oblačila; »Unit 1: … (1/4)« → Unit 1: …; različni »Unit 1: …« → Unit 1). Na strani teme so
  čipi »Deli:« (Vse, Del 1 …). Kjer ima razred Unite iz učbenika (5., 6.), so ti zgoraj pod »📘 Učbenik«, vse ostalo
  pa v zloženi »📚 Knjižnici besed« (privzeto zaprta). Združevanje je samo na strani (`zdruziTeme` v `js/podatki.js`),
  datoteke in statistika (po besedah) ostanejo iste. Novi del teme naj ima isto ime s številko na koncu.
- Razredi 1. do 9. (datoteke `r13-*`, `r4-*`, `r5-*`, `r6-*`, `r79-*`, `fraze-*`) so iz seznamov kolega
  G. Š. (december 2026), razvrščeni po temah; velike teme so razdeljene na dele do 40 besed.
- Besede, zveze in povedi aplikacija loči sama (pika, klicaj ali vprašaj na koncu pomeni poved).

**Slike pri besedah (od 6. 12. 2026, Nino: za mlajše, ki še slabo berejo):** `besede/slike.txt` je en slovar
`angleško = emoji` za vse nabore (~600 besed, ~2000 kartic ima sliko). Ujema se cela beseda (velike črke, `a/an/the/to`
in oblike `a / b` niso pomembne; povedi nimajo slike). Besede z več pomeni dobijo izjemo
`angleško = začetek slovenskega = emoji` (prazno = brez slike, npr. `square = trg =`). Samo besede, ki jih slika
nedvoumno pokaže; ljudi in poklicev ne rišemo z osebami (🩺 za zdravnika). Slika je na obeh straneh kartice in
na koncu runde. Teh emojijev NI v pisavi `brihta-emoji.woff2` (bila bi 2 MB): nariše jih sistemska pisava.

Nato:

```
python3 orodja/besede.py --preveri   # samo preveri
python3 orodja/besede.py             # zgradi <id>.json?v=… in nabori.json
```

Nov emoji (npr. v `Emoji:`): `python3 orodja/emoji_pisava.py` (potrebuje fonttools in brotli).
Nato commit + push na `main`. Stran se osveži v 1 do 2 minutah.

## Prijava in napredek

- Prijava je z Brihta računom (isti kot na Šoli in v Brihta-MAT, 4 živali). Ker so vse strani na
  brihta.github.io, je kdor je prijavljen na Šoli, prijavljen tudi tukaj.
- Brez prijave učenec vadi kot gost (vse ostane na napravi). Gostovo stanje se ob prijavi odloži
  in ob odjavi vrne, da se otroci na skupni napravi ne pomešajo.
- Prijavljenemu se točke, niz dni, dosežki in škatle besed shranijo v Supabase
  (`supabase_anglescina.sql`: tabeli `ang_stanje`, `ang_dnevi`). Pri dveh napravah zmaga večja
  vrednost, škatla iz novejšega odgovora. Naprava odgovor strežnika vedno združi (nikoli prepiše).
- Učitelj (prijava kot na Šoli) na `#/ucitelj` vidi pregled razreda: vaja ta teden, točnost,
  znane besede, točnost po enotah, najtežje besede. Imena učencev so samo v bazi, nikoli v repozitoriju.
