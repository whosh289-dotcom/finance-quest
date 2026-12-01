"""One-time cleanup of unreliable logo sources in src/data/stocks.json.

unavatar.io and icon.horse served tiny favicons (often 32-48px) that looked
blurry in the 44px tiles and could fail under rate limits. Prefer FMP's full
colour PNGs; use a crisp SVG from Simple Icons or Wikimedia where FMP has no
logo. Also fills in the missing Berkshire Hathaway logo.
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STOCKS = ROOT / "src" / "data" / "stocks.json"

FALLBACKS = {
    "SENSEX": "https://commons.wikimedia.org/wiki/Special:FilePath/Bombay_Stock_Exchange_logo.svg?width=240",
    "HDFCBANK": "https://cdn.simpleicons.org/hdfcbank/004C8F",
    "ICICIBANK": "https://cdn.simpleicons.org/icicibank/F7911E",
    "RELIANCE": "https://cdn.simpleicons.org/relianceindustrieslimited/0B4EA2",
    "ADANIENT": "https://commons.wikimedia.org/wiki/Special:FilePath/Adani_Group_logo.svg?width=240",
    "BHARTIARTL": "https://cdn.simpleicons.org/airtel/E40000",
    "SBIN": "https://commons.wikimedia.org/wiki/Special:FilePath/State_Bank_of_India.svg?width=240",
}

# Some FMP logos are opaque squares (TCS blue, Tencent blue, Apple white,
# Berkshire indigo) instead of transparent marks. On the white logo tile they
# look like a coloured/white box behind the logo, so use transparent SVGs.
TRANSPARENT_OVERRIDES = {
    "AAPL": "https://commons.wikimedia.org/wiki/Special:FilePath/Apple_logo_black.svg?width=240",
    "MSFT": "https://commons.wikimedia.org/wiki/Special:FilePath/Microsoft_logo_(2012).svg?width=240",
    "0700.HK": "https://commons.wikimedia.org/wiki/Special:FilePath/Tencent_Logo.svg?width=240",
    "TCS": "https://commons.wikimedia.org/wiki/Special:FilePath/TATA_Consultancy_Services_Logo.svg?width=240",
    "BRK.B": "https://commons.wikimedia.org/wiki/Special:FilePath/Berkshire-Hathaway-Logo.svg?width=240",
}

# FMP has no artwork for these newly listed assets. Use a crisp public mark
# where one exists; otherwise leave logo_url empty so the UI renders its sharp
# monogram tile instead of a broken image request.
BROKEN_LOGO_FIXES = {
    "ARE&M": "https://commons.wikimedia.org/wiki/Special:FilePath/Amara%20Raja%20Energy%20and%20Mobility%20logo.png?width=240",
    "GROWW": "https://commons.wikimedia.org/wiki/Special:FilePath/Groww%20app%20logo.png?width=240",
    "CANHLIFE": "https://commons.wikimedia.org/wiki/Special:FilePath/Canara%20HSBC%20Life%20Insurance%20Wikipedia%20Logo.jpg?width=240",
    "GMRAIRPORT": "https://commons.wikimedia.org/wiki/Special:FilePath/GMR%20Group%20(logo).svg?width=240",
    "HDBFS": "https://commons.wikimedia.org/wiki/Special:FilePath/Logo%20of%20the%20HDB%20Financial%20Services.svg?width=240",
    "J&KBANK": "https://commons.wikimedia.org/wiki/Special:FilePath/Jkgb%20logo.png?width=240",
    "LGEINDIA": "https://cdn.simpleicons.org/lg/000000",
    "M&M": "https://cdn.simpleicons.org/mahindra/000000",
    "SKYD": "https://commons.wikimedia.org/wiki/Special:FilePath/Skydance%20Media%202020.svg?width=240",
    "TATACAP": "https://commons.wikimedia.org/wiki/Special:FilePath/Tata%20Capital%20Logo-01.jpg?width=240",
    "TMPV": "https://commons.wikimedia.org/wiki/Special:FilePath/Tata%20Motors%20Logo.svg?width=240",
    "FIRSTCRY": "",
    "COHANCE": "",
    "EMMVEE": "",
    "GVT&D": "",
    "ICICIAMC": "",
    "JAINREC": "",
    "LENSKART": "",
    "M&MFIN": "",
    "PINELABS": "",
    "PIRAMALFIN": "",
    "TENNIND": "",
    "TRAVELFOOD": "",
    "VMRK": "",
    "VYLR": "",
}

# Natural aspect ratios of the replacement artwork, used to keep wide
# wordmarks readable inside the logo tile.
LOGO_ASPECTS = {
    "ARE&M": 5.1,
    "GROWW": 3.7,
    "CANHLIFE": 1,
    "GMRAIRPORT": 2.7,
    "HDBFS": 4.2,
    "J&KBANK": 3.3,
    "LGEINDIA": 1,
    "M&M": 1,
    "SKYD": 5.8,
    "TATACAP": 2.5,
    "TMPV": 8.6,
}


def main():
    stocks = json.loads(STOCKS.read_text(encoding="utf-8"))
    trim_path = ROOT / "src" / "data" / "logo-trim.json"
    trims = json.loads(trim_path.read_text(encoding="utf-8"))
    changed = []

    for stock in stocks:
        ticker = stock["ticker"]
        url = stock.get("logo_url") or ""
        unreliable = "unavatar.io" in url or "icon.horse" in url

        if ticker in BROKEN_LOGO_FIXES:
            stock["logo_url"] = BROKEN_LOGO_FIXES[ticker]
            if ticker in LOGO_ASPECTS:
                trims[ticker] = {
                    "x": 0,
                    "y": 0,
                    "w": 1,
                    "h": 1,
                    "ar": LOGO_ASPECTS[ticker],
                }
            changed.append(ticker)
            continue

        if ticker in TRANSPARENT_OVERRIDES:
            stock["logo_url"] = TRANSPARENT_OVERRIDES[ticker]
            changed.append(ticker)
            continue

        if ticker == "BRK.B" and not url:
            stock["logo_url"] = "https://financialmodelingprep.com/image-stock/BRK.B.png"
            changed.append(ticker)
            continue

        if not unreliable:
            continue

        if ticker in FALLBACKS:
            stock["logo_url"] = FALLBACKS[ticker]
        else:
            stock["logo_url"] = f"https://financialmodelingprep.com/image-stock/{ticker}.png"
        changed.append(ticker)

    STOCKS.write_text(json.dumps(stocks, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    trim_path.write_text(json.dumps(trims, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Updated {len(changed)} logos: {', '.join(changed)}")


if __name__ == "__main__":
    main()
