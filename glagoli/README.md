# Nepravilni glagoli (samostojna enota, za vse razrede)

Zgoraj je ista glava kot v aplikaciji (🔥 niz, točke, zvok, račun s prijavo in odjavo): modul na dnu index.html uvozi
`../js/racun.js`, `stanje.js`, `dosezki.js`; slog glave in okna za prijavo je kopija iz `css/app.css` (polja za pisanje so zato `.polje`, ne `.okno`).
Igra šteje kot vaja (`window.brihtaAng`): pravilno = ding (`zvok.prav`) in točke za medaljo (mreža in Dopolni 1, Mojster in
tekmovanje 2), napaka = nizek ton, konec = fanfara; vsaka točka šteje tudi v niz dni 🔥. Emma izgovori družino 0,3 s po dingu.

Pas »🧩 Nepravilni glagoli« na domači strani (ne v razredu, da igrajo tudi 5. in 6. razred).
Naslov: brihta.github.io/anglescina/glagoli/ (`?vse` odklene vse stopnje, za učitelja).

**Pot (od 7. 12. 2026, ker je bil zemljevid vseh 5 sklopov predolg in nejasen):** zgoraj izbira 5 sklopov (po 20 glagolov
po vrstnem redu plakata), pod njo samo izbrani sklop s 4 koraki po 10 glagolov (trenutni korak ima »▶ Igraj«), nato
»Vaja dela mojstra!« za ta sklop. Sklop se odklene, ko ima prejšnji ⭐⭐ pri Mojstru
(učitelj in `?vse` vidita vse). Ob odprtju je izbran sklop, kjer je otrok.
Tekmovanje »Napiši v 2 minutah« je šesta ključavnica (⭐ Tekma) in NAGRADA (Nino, 6. 12. 2026): odklene se, ko so obvladani
vsi sklopi (⭐⭐ pri Mojstru v sklopu 5). Zaklenjen zavihek pokaže, kateri sklopi še manjkajo. Ko je vse obvladano, se stran
odpre na tekmi.
Med stopnjo je v zgornji vrstici merilo zvezdic (★★☆ ❌ n), pod piko pa vrstica, koliko napak še sme, da obdrži ⭐⭐
(Nino, 6. 12. 2026). Ob izgubi zvezdice merilo poskoči. Pravila so v `MEJE` in `zvezdeZa` (isto za merilo in konec).
1. 🧩 Najdi družino: na mreži 3 × 3 tri oblike med lažnimi (vrstni red ni pomemben).
2. 🔢 Po vrsti: ista mreža, klik po vrsti infinitive › past simple › past participle.
3. ✏️ Dopolni: ena oblika manjka (največkrat past ali participle), napiši jo.
4. 🏆 Mojster: slovenska beseda → napiši vse tri oblike.

Zvezdice: mreža 0 napak ⭐⭐⭐, do 2 ⭐⭐; pisanje do 1 ⭐⭐⭐, do 3 ⭐⭐. Korak se odklene pri ⭐⭐ v prejšnjem. Zgrešen glagol pri pisanju pride še enkrat na vrsto.
Pri pisanju presledek skoči v naslednji kvadratek, v zadnjem odda (`presledekNaprej`); pri must › had to in be › was / were
presledek ostane, dokler oblika ni napisana do konca.
Pisanje sprejme druge pravilne oblike (burned, dreamed, learned, smelled, lighted, mowed, gotten; pri be was ali were);
velike črke, presledki in pika niso pomembni (`DRUGE`, `sprejemljive` v index.html).
**Vaja dela mojstra!**: koliko družin izbranega sklopa najde v 1 minuti (ura med animacijo stoji, napaka −2 s), vedno s pomenom.
**✍️ Napiši v 2 minutah** (tekmovanje, od 7. 12. 2026; prej 1 minuta in cel glagol): slovenska beseda → vse tri oblike,
vseh 102 premešano, točka za vsako pravilno obliko (rekord `glagoli_pisi2`; SQL `supabase_glagoli_2min.sql`); napačen odgovor pokaže pravo
družino (brez glasu, Nino 7. 12. 2026) in igra gre takoj naprej; na koncu so vse napake (napisano, prečrtano, in prav). Polja ostanejo ista, fokus se premakne v oddaji (tipkovnica na telefonu ostane odprta).
**🏆 Lestvica**: ta teden (od ponedeljka) in vseh časov, vsak učenec enkrat z najboljšim rezultatom, ime + razred.
Vidi jo samo prijavljen učenec ali učitelj. Gost igra, a ne pride na lestvico.

Napredek: na napravi (localStorage `glagoli_napredek`, `glagoli_minuta_<namig|brez>_<sklop>`, `glagoli_pisi`; prijavljen
učenec ima ključe s pripono `_<id>`, da se otroci na skupni napravi ne pomešajo) in za prijavljenega še v bazi
(`supabase_glagoli.sql`: `ang_glagoli_shrani` združi, večja vrednost zmaga; `ang_glagoli_tekma`, `ang_glagoli_lestvica`).

- `glagoli.js`: 102 glagola (oblike, pomen, 3 lažne oblike). Lažna oblika ne sme biti prava oblika nobenega glagola
  (tudi ne druga pravilna, npr. learned, burned, hanged, lied, felled, founded).
- `zvok/<infinitiv>.mp3`: glas Emma (Kokoro, Nino ga je izbral 6. 12. 2026), cela družina v enem dihu, izdih odrezan.
  Nov ali popravljen glagol posnameš z:

```
cd ~/Documents/Brihta-glas
venv/bin/python posnemi.py ~/Documents/Shared_documents/GitHub/anglescina/glagoli/zvok "swim=swim, swam, swum."
```

  Če model besedo izgovori narobe, v `glagoli.js` dodaj `glas:` z zapisom po izgovorjavi (read → `read, red, red.`).
