#!/usr/bin/env python3
"""Brihta-ANG: zgradi podatke aplikacije iz seznamov besed v mapi `besede/`.

Vsak nabor je ena datoteka `besede/<id>.txt` (id = ime datoteke, npr. unit6):

    Naslov: Unit 6
    # komentar
    hair = lase
    a big dog = velik pes
    I like apples. = Rad imam jabolka.
    funny = zabaven / smešen

- Vsaka vrstica: angleško = slovensko (s presledkoma okoli =).
- Več pravilnih oblik loči s » / « (pokažejo se skupaj).
- Neobvezne glave: `Naslov:`, `Vrstni red:` (število, manjše je prej),
  `Vse enote: ne` (nabor ne gre v »Vse besede« svoje skupine), `Emoji:` (sličica na ploščici),
  `Skupina:` (id iz besede/skupine.txt, npr. r5; privzeto »enote«).
- Skupine (razredi) so v besede/skupine.txt: `id = ime = emoji`, v vrstnem redu prikaza.

Uporaba:
    python3 orodja/besede.py --preveri   # samo preveri
    python3 orodja/besede.py             # preveri in zapiše <id>.json in nabori.json
"""
import hashlib, json, re, sys
from pathlib import Path

KOREN = Path(__file__).resolve().parent.parent
MAPA = KOREN / "besede"
GLAVE = {"naslov", "vrstni red", "vse enote", "emoji", "skupina"}
SKUPINE = MAPA / "skupine.txt"
SLIKE = MAPA / "slike.txt"   # angleško = emoji (velja v vseh naborih)


def kljuc_slike(en, clen=True):
    s = re.sub(r"\s+", " ", en.strip().lower())
    return re.sub(r"^(a|an|the|to) ", "", s) if clen else s


def slike():
    """Slovar emojijev {beseda: emoji} in izjeme {beseda: [(začetek slovenskega, emoji)]}.
    Izjema je vrstica »angleško = slovensko = emoji« (emoji je lahko prazen: brez slike)."""
    out, izjeme, napake = {}, {}, []
    if not SLIKE.exists():
        return (out, izjeme), napake
    for st, vr in enumerate(SLIKE.read_text(encoding="utf-8").splitlines(), 1):
        vr = vr.strip()
        if not vr or vr.startswith("#"):
            continue
        deli = [d.strip() for d in re.split(r" =(?: |$)", vr)]
        if len(deli) == 3:
            izjeme.setdefault(kljuc_slike(deli[0], False), []).append((deli[1].lower(), deli[2]))
            continue
        if len(deli) != 2:
            napake.append(f"slike.txt:{st}: pričakujem »angleško = emoji« ali »angleško = slovensko = emoji«: {vr}")
            continue
        k, e = kljuc_slike(deli[0], False), deli[1]
        if k in out and out[k] != e:
            napake.append(f"slike.txt:{st}: »{k}« ima že sliko {out[k]}")
        out[k] = e
    return (out, izjeme), napake


def slika_za(en, sl, slovar):
    """Cela beseda, nato brez »a/an/the/to«, nato katera koli oblika iz »a / b«. Povedi nimajo slike."""
    out, izjeme = slovar
    if re.search(r"[.!?]$", en.strip()):
        return ""
    kandidati = [kljuc_slike(en, False), kljuc_slike(en)]
    for x in en.split("/"):
        kandidati += [kljuc_slike(x, False), kljuc_slike(x)]
    for k in kandidati:
        for zacetek, e in izjeme.get(k, []):
            if sl.lower().startswith(zacetek):
                return e
        if k in out:
            return out[k]
    return ""


def vrsta(en):
    """word / phrase / sentence (enako kot je app ugibal doslej)."""
    t = en.strip()
    if re.search(r"[.!?]$", t):
        return "sentence"
    n = len(t.split("/")[0].split())
    return "word" if n == 1 else "sentence" if n >= 5 else "phrase"


def preberi(pot):
    napake, opozorila = [], []
    glava = {"naslov": pot.stem, "vrstni red": "100", "vse enote": "da", "emoji": "", "skupina": "enote"}
    besede = []
    for st, vrstica in enumerate(pot.read_text(encoding="utf-8").splitlines(), 1):
        s = vrstica.strip()
        if not s or s.startswith("#"):
            continue
        m = re.match(r"^([A-Za-zČŠŽčšž ]+):\s*(.*)$", s)
        if m and m.group(1).strip().lower() in GLAVE and " = " not in s:
            glava[m.group(1).strip().lower()] = m.group(2).strip()
            continue
        deli = s.split(" = ")
        if len(deli) != 2 or not deli[0].strip() or not deli[1].strip():
            napake.append(f"{pot.name}:{st}: pričakujem »angleško = slovensko«: {s}")
            continue
        en, sl = (re.sub(r"\s+", " ", d.strip()) for d in deli)
        besede.append({"en": en, "sl": sl, "vrstica": st})

    # podvojeno
    po_en, po_sl = {}, {}
    for b in besede:
        po_en.setdefault(b["en"].lower(), []).append(b)
        po_sl.setdefault(b["sl"].lower(), []).append(b)
    for kljuc, sk in list(po_en.items()) + list(po_sl.items()):
        if len(sk) < 2:
            continue
        vrst = ", ".join(str(b["vrstica"]) for b in sk)
        if len({(b["en"].lower(), b["sl"].lower()) for b in sk}) == 1:
            sporocilo = f"{pot.name}: podvojeno »{sk[0]['en']} = {sk[0]['sl']}« (vrstice {vrst})"
            if sporocilo not in napake:
                napake.append(sporocilo)
        else:
            napake.append(
                f"{pot.name}: »{kljuc}« ima več prevodov (vrstice {vrst}); združi jih v eno vrstico z » / «, "
                "sicer je pri kvizu pravilni odgovor lahko ponujen kot napačen")
    if not besede:
        napake.append(f"{pot.name}: ni nobene besede")
    try:
        red = int(glava["vrstni red"])
    except ValueError:
        napake.append(f"{pot.name}: »Vrstni red« mora biti število")
        red = 100
    nabor = {
        "id": pot.stem,
        "name": glava["naslov"],
        "order": red,
        "inAll": glava["vse enote"].lower() not in ("ne", "no"),
        "emoji": glava["emoji"],
        "group": glava["skupina"],
        "items": [{"question": b["sl"], "answer": b["en"], "type": vrsta(b["en"])} for b in besede],
    }
    if not re.fullmatch(r"[a-z0-9_-]+", pot.stem):
        napake.append(f"{pot.name}: ime datoteke naj ima samo male črke, številke, - in _ (npr. unit6.txt)")
    return nabor, napake, opozorila


def skupine():
    out = []
    for vr in SKUPINE.read_text(encoding="utf-8").splitlines():
        vr = vr.strip()
        if not vr or vr.startswith("#"):
            continue
        deli = [d.strip() for d in vr.split(" = ")]
        if len(deli) != 3:
            sys.exit(f"skupine.txt: pričakujem »id = ime = emoji«: {vr}")
        out.append({"id": deli[0], "name": deli[1], "emoji": deli[2]})
    return out


def naravno(s):
    return [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", s)]


def main():
    samo_preveri = "--preveri" in sys.argv
    datoteke = sorted((p for p in MAPA.glob("*.txt") if p not in (SKUPINE, SLIKE)), key=lambda p: naravno(p.stem))
    nabori, napake = [], []
    sk = skupine()
    slovar, napake = slike()
    idji = [g["id"] for g in sk]
    for p in datoteke:
        n, nap, _ = preberi(p)
        nabori.append(n)
        napake += nap
        if n["group"] not in idji:
            napake.append(f"{p.name}: skupine »{n['group']}« ni v skupine.txt")
    for n in nabori:
        print(f"  {n['name']:<14} {len(n['items']):>4}  ({n['id']}.txt)")
    if napake:
        print("\n❌ Napake:")
        for n in napake:
            print("  -", n)
        sys.exit(1)
    print(f"✅ {len(nabori)} naborov, {sum(len(n['items']) for n in nabori)} besed, brez napak.")
    if samo_preveri:
        return
    for n in nabori:
        for it in n["items"]:
            e = slika_za(it["answer"], it["question"], slovar)
            if e:
                it["pic"] = e
    s_sliko = sum(1 for n in nabori for it in n["items"] if "pic" in it)
    print(f"🖼️  {s_sliko} besed ima sliko (besede/slike.txt).")
    nabori.sort(key=lambda n: (idji.index(n["group"]), n["order"], naravno(n["id"])))
    seznam = []
    for n in nabori:
        vsebina = json.dumps(n["items"], ensure_ascii=False, indent=2) + "\n"
        (KOREN / f"{n['id']}.json").write_text(vsebina, encoding="utf-8")
        # ?v= se spremeni samo, ko se spremenijo besede: brskalnik sme datoteko hraniti
        v = hashlib.sha1(vsebina.encode()).hexdigest()[:8]
        seznam.append({"id": n["id"], "name": n["name"], "url": f"{n['id']}.json?v={v}",
                       "count": len(n["items"]), "inAll": n["inAll"], "emoji": n["emoji"],
                       "group": n["group"]})
    izhod = {"groups": sk, "sets": seznam}
    (KOREN / "nabori.json").write_text(json.dumps(izhod, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Zapisano: nabori.json in {len(nabori)} datotek .json")


if __name__ == "__main__":
    main()
