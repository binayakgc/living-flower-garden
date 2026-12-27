"""
Builds public/regions/<COUNTRY>.json: a light list of places and the state or
region each is in, so the calendar can pick a visitor's state from their
rounded "Use my area" location on their own device (nothing is sent anywhere).

Places come from GeoNames (cities with 1000+ people, CC BY 4.0,
https://www.geonames.org), as packaged by `reverse_geocoder`. Only countries
whose holidays differ by state get a file. Run after build-holidays.py:
    python -m pip install holidays reverse_geocoder
    python scripts/build-regions.py
"""
import csv
import json
import os
import pathlib
import re
import unicodedata

import holidays
import reverse_geocoder

ROOT = pathlib.Path(__file__).resolve().parent.parent / "public"
OUT = ROOT / "regions"
GRID = 0.1  # one place per ~10 km square is plenty, as the location is rounded to ~10 km anyway
DROP = re.compile(r"\b(state|province|provincia|region|regione|prefecture|county|department|departement|governorate|"
                  r"district|territory|oblast|of|the|and|autonomous|community|comunidad|city|land|federal|capital)\b")


# English names GeoNames uses where the holiday data uses local ones
EXONYMS = {
    "DE": {"Bavaria": "BY", "Baden-Wuerttemberg": "BW", "Lower Saxony": "NI", "North Rhine-Westphalia": "NW", "Rhineland-Palatinate": "RP",
           "Saxony": "SN", "Saxony-Anhalt": "ST", "Thuringia": "TH", "Hesse": "HE", "Mecklenburg-Western Pomerania": "MV"},
    "CH": {"Geneva": "GE", "Grisons": "GR", "Lucerne": "LU", "Saint Gallen": "SG", "Zurich": "ZH", "Bern": "BE", "Valais": "VS",
           "Basel-City": "BS", "Neuchatel": "NE", "Fribourg": "FR"},
    "ES": {"Andalusia": "AN", "Balearic Islands": "IB", "Basque Country": "PV", "Canary Islands": "CN", "Catalonia": "CT",
           "Castille and Leon": "CL", "Castille-La Mancha": "CM", "Valencia": "VC", "Navarre": "NC", "Aragon": "AR", "Murcia": "MC", "Madrid": "MD"},
    "BR": {"Federal District": "DF"},
    "IN": {"NCT": "DL", "Pondicherry": "PY", "Laccadives": "LD"},
    "AT": {"Burgenland": "1", "Carinthia": "2", "Lower Austria": "3", "Upper Austria": "4", "Salzburg": "5", "Styria": "6",
           "Tyrol": "7", "Vorarlberg": "8", "Vienna": "9"},
    "NZ": {"Manawatu-Wanganui": "MWT"},
    "MY": {"Penang": "07"},
}


def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z ]", " ", s)
    return " ".join(DROP.sub(" ", s).split())


def main():
    index = json.loads((ROOT / "holidays" / "index.json").read_text(encoding="utf-8"))
    rows = {}
    path = os.path.join(os.path.dirname(reverse_geocoder.__file__), "rg_cities1000.csv")
    with open(path, encoding="utf-8") as f:
        for r in csv.DictReader(f):
            rows.setdefault(r["cc"], []).append(r)
    OUT.mkdir(parents=True, exist_ok=True)
    report = []
    for code in index["countries"]:
        data = json.loads((ROOT / "holidays" / f"{code}.json").read_text(encoding="utf-8"))
        subs = data.get("sub") or {}
        # only worth it where some holiday is limited to some states
        if not subs or not any(h[4] != "*" for h in data["h"]):
            continue
        names = {}
        for k, n in subs.items():
            names[norm(n)] = k
            names[norm(k)] = k
        for alias, k in EXONYMS.get(code, {}).items():
            if k in subs:
                names[norm(alias)] = k
        try:
            for alias, k in (holidays.country_holidays(code).subdivisions_aliases or {}).items():
                names.setdefault(norm(alias), k)
        except Exception:
            pass
        keys = list(subs)
        seen, pts, unmatched = set(), [], set()
        for r in rows.get(code, []):
            a = norm(r["admin1"])
            k = names.get(a) or next((v for n, v in names.items() if n and len(n) > 3 and (n in a or a in n)), None) if a else None
            if not k:
                unmatched.add(r["admin1"])
            lat, lon = float(r["lat"]), float(r["lon"])
            cell = (round(lat / GRID), round(lon / GRID))
            if cell in seen:
                continue
            seen.add(cell)
            pts.append([round(lat, 2), round(lon, 2), keys.index(k) if k else -1])
        matched = sum(1 for p in pts if p[2] >= 0)
        if matched < 3 or matched < 0.6 * len(pts):
            report.append(f"{code}: left out, only {matched}/{len(pts)} places matched")
            continue
        found = {keys[p[2]] for p in pts if p[2] >= 0}
        (OUT / f"{code}.json").write_text(json.dumps({"subs": keys, "p": pts}, separators=(",", ":")), encoding="utf-8")
        report.append(f"{code}: {len(pts)} places, {len(found)}/{len(keys)} regions" + (f", unmatched {sorted(unmatched)[:4]}" if unmatched else ""))
    print("\n".join(report))


if __name__ == "__main__":
    main()
