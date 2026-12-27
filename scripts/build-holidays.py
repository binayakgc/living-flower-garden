"""
Builds the calendar's holiday files: public/holidays/<COUNTRY>.json and index.json.

Data comes from the open-source `holidays` Python package (MIT licence,
https://github.com/vacanza/holidays), which covers about 200 countries and
their states or provinces, including lunar festivals such as Dashain, Tihar,
Diwali and Chinese New Year. Nothing is fetched from third parties at run time:
the site only reads these files from its own server.

Run again to add years or pick up corrections:
    python -m pip install holidays tzdata
    python scripts/build-holidays.py
"""
import json
import pathlib
from importlib import resources

import holidays

YEARS = list(range(2025, 2036))
OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "holidays"


def english(cls):
    langs = cls.supported_languages or ()
    for lang in (f"en_{cls.country}", "en_US", "en_GB", "en_AU", "en_IN"):
        if lang in langs:
            return lang
    return None


def collect(code, subdiv, category, lang):
    try:
        h = holidays.country_holidays(code, subdiv=subdiv, years=YEARS, categories=(category,), language=lang)
    except Exception:
        return {}
    out = {}
    for d, names in h.items():
        for n in names.split("; "):
            out[(d.isoformat(), n)] = True
    return out


def build(code):
    base = holidays.country_holidays(code)
    lang = english(base)
    local_lang = base.default_language
    use_local = lang and local_lang and not local_lang.startswith("en")
    subs = [s for s in (base.subdivisions or ()) if s not in getattr(base, "_deprecated_subdivisions", ())]
    aliases = {}
    for name, sub in (getattr(base, "subdivisions_aliases", {}) or {}).items():
        # the fullest plain name, e.g. "Auckland" rather than "AU"
        rank = (len(name) > 3, name.isascii(), len(name))
        best = aliases.get(sub)
        if best is None or rank > (len(best) > 3, best.isascii(), len(best)):
            aliases[sub] = name
    cats = list(base.supported_categories or ("public",))
    cats = [c for c in cats if c not in ("workday", "school")]  # working Saturdays and school terms are not events
    entries = {}
    for ci, cat in enumerate(cats):
        national = collect(code, None, cat, lang)
        per_sub = {s: collect(code, s, cat, lang) for s in subs}
        keys = set(national)
        for s in subs:
            keys |= set(per_sub[s])
        for key in keys:
            if key in national:
                where = "*"
            else:
                where = [s for s in subs if key in per_sub[s]]
                if subs and len(where) == len(subs):
                    where = "*"
            entries.setdefault((key, ci), where)
    local_names = {}
    if use_local:
        for cat in cats:
            en = holidays.country_holidays(code, years=YEARS, categories=(cat,), language=lang)
            lo = holidays.country_holidays(code, years=YEARS, categories=(cat,), language=local_lang)
            for d in en:
                a, b = en[d].split("; "), lo.get(d, "").split("; ")
                if len(a) == len(b):
                    for x, y in zip(a, b):
                        if x != y:
                            local_names[(d.isoformat(), x)] = y
    rows = []
    for ((d, name), ci), where in sorted(entries.items()):
        rows.append([d, name, local_names.get((d, name)), ci, where])
    return {
        "years": [YEARS[0], YEARS[-1]],
        "cat": cats,
        "sub": {s: aliases.get(s, s) for s in subs},
        "h": rows,
    }


def zones():
    tab = resources.files("tzdata") / "zoneinfo" / "zone.tab"
    out = {}
    for line in tab.read_text(encoding="utf-8").splitlines():
        if line.startswith("#") or not line.strip():
            continue
        parts = line.split("\t")
        out[parts[2]] = parts[0]
    # older names that some browsers still report
    out.update({"Asia/Calcutta": "IN", "Asia/Katmandu": "NP", "Asia/Saigon": "VN", "Asia/Rangoon": "MM",
                "Asia/Dacca": "BD", "Australia/ACT": "AU", "Australia/NSW": "AU", "Europe/Kiev": "UA",
                "Pacific/Truk": "FM", "America/Buenos_Aires": "AR", "Asia/Ulan_Bator": "MN"})
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    codes = sorted(c for c in holidays.list_supported_countries() if len(c) == 2)
    done = []
    for code in codes:
        try:
            data = build(code)
        except Exception as e:  # a country that fails to build is left out, not guessed
            print("skip", code, e)
            continue
        if not data["h"]:
            continue
        (OUT / f"{code}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        done.append(code)
    index = {"source": "holidays (MIT) https://github.com/vacanza/holidays", "version": holidays.__version__,
             "years": [YEARS[0], YEARS[-1]], "countries": done, "tz": zones()}
    (OUT / "index.json").write_text(json.dumps(index, separators=(",", ":")), encoding="utf-8")
    print(len(done), "countries")


if __name__ == "__main__":
    main()
