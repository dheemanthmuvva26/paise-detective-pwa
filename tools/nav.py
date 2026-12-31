# Daily fund prices for the app: reads AMFI's public NAV list and writes nav.json as {"d": latest date, "n": {ISIN: NAV}}.
# Only public prices go in this file. Nobody's holdings are here; each phone multiplies its own units by these prices.
import json, sys, urllib.request, datetime
SRC = ["https://www.amfiindia.com/spages/NAVAll.txt", "https://portal.amfiindia.com/spages/NAVAll.txt"]
MON = {m: i for i, m in enumerate(["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"], 1)}

def parse(text):
    navs, latest = {}, ""
    for line in text.splitlines():
        f = [x.strip() for x in line.split(";")]
        if len(f) < 6:
            continue
        try:
            nav = float(f[-2])  # the price and its date are the last two columns (AMFI added Plan and Option columns before them)
        except ValueError:
            continue
        try:
            d, m, y = f[-1].split("-")
            day = f"{int(y):04d}-{MON[m[:3].upper()]:02d}-{int(d):02d}"
        except (ValueError, KeyError):
            continue
        for isin in (f[1], f[2]):
            if isin.startswith("IN") and len(isin) == 12:
                navs[isin] = round(nav, 4)
        latest = max(latest, day)
    return {"d": latest, "n": navs}

def main(out="nav.json"):
    text = None
    for url in SRC:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "paisa-detective-nav"}), timeout=60) as r:
                text = r.read().decode("utf-8", "replace")
            break
        except Exception as e:
            print("could not read", url, e, file=sys.stderr)
    if not text:
        sys.exit(1)
    data = parse(text)
    if len(data["n"]) < 1000:
        print("too few prices, keeping the old file", file=sys.stderr)
        print("read", len(text), "characters; start:", repr(text[:300]), file=sys.stderr)
        sys.exit(1)
    with open(out, "w") as f:
        json.dump(data, f, separators=(",", ":"), sort_keys=True)
    print(data["d"], len(data["n"]), "prices")

if __name__ == "__main__":
    main(*sys.argv[1:])
