# Nepravilni glagoli (samostojna enota, za vse razrede)

Pas »🧩 Nepravilni glagoli« na domači strani (ne v razredu, da igrajo tudi 5. in 6. razred).
Naslov: brihta.github.io/anglescina/glagoli/ (`?vse` odklene vse stopnje, za učitelja).

**Zemljevid:** 5 sklopov (po 20 glagolov po vrstnem redu šolskega plakata) × 4 stopnje, vsaka po 10 glagolov:
1. 🧩 Najdi družino: na mreži 3 × 3 tri oblike med lažnimi (vrstni red ni pomemben).
2. 🔢 Po vrsti: ista mreža, klik po vrsti infinitive › past simple › past participle.
3. ✏️ Dopolni: ena oblika manjka (največkrat past ali participle), napiši jo.
4. 🏆 Mojster: slovenska beseda → napiši vse tri oblike.

Zvezdice: mreža 0 napak ⭐⭐⭐, do 2 ⭐⭐; pisanje do 1 ⭐⭐⭐, do 3 ⭐⭐. Stopnja se odklene pri ⭐⭐ v prejšnji,
1. stopnja vsakega sklopa je odprta. Zgrešen glagol pri pisanju pride še enkrat na vrsto.
Pisanje sprejme druge pravilne oblike (burned, dreamed, learned, smelled, lighted, mowed, gotten; pri be was ali were);
velike črke, presledki in pika niso pomembni (`DRUGE`, `sprejemljive` v index.html).
**Vaja dela mojstra!**: koliko družin v 1 minuti (ura med animacijo stoji, napaka −2 s), sklop izbere otrok, tudi »Vsi 102«.
**✍️ Napiši v 1 minuti** (tekmovanje): slovenska beseda → vse tri oblike, vseh 102 premešano; napačen odgovor pokaže pravo
družino in igra gre takoj naprej. Polja ostanejo ista, fokus se premakne v oddaji (tipkovnica na telefonu ostane odprta).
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
