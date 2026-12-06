# Glagolska družina (nepravilni glagoli)

Igra za 7. razred: na mreži 3 × 3 poišči tri oblike nepravilnega glagola med lažnimi oblikami.
**Vaja dela mojstra** (koliko v 1 minuti; ura med animacijo stoji, napaka −2 s) in **Vadba** (10 glagolov).
Sklopi po 20 glagolov po vrstnem redu šolskega plakata; rekordi so na napravi (localStorage), po sklopu in načinu.
Naslov: brihta.github.io/anglescina/glagoli/ (s strani še ni povezave).

- `glagoli.js`: 102 glagola (oblike, pomen, 3 lažne oblike). Lažna oblika ne sme biti prava oblika nobenega glagola
  (tudi ne druga pravilna, npr. learned, burned, hanged, lied, felled, founded).
- `zvok/<infinitiv>.mp3`: glas Emma (Kokoro, Nino ga je izbral 6. 12. 2026), cela družina v enem dihu, izdih odrezan.
  Nov ali popravljen glagol posnameš z:

```
cd ~/Documents/Brihta-glas
venv/bin/python posnemi.py ~/Documents/Shared_documents/GitHub/anglescina/glagoli/zvok "swim=swim, swam, swum."
```

  Če model besedo izgovori narobe, v `glagoli.js` dodaj `glas:` z zapisom po izgovorjavi (read → `read, red, red.`).
