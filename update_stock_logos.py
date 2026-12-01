import json

stocks_file = "/Users/bhaviksakarkar/Documents/Antigravity/trade-pulse-quiz/src/data/stocks.json"

with open(stocks_file) as f:
    stocks = json.load(f)

# High-quality vector SVG / CDN logos with white or vibrant colors optimized for BLACK boxes
LOGOS = {
    # Commodities & Crypto
    "XAUUSD": "https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63539be1e374abb39ad290f82e063e686dd09b/svg/color/xau.svg",
    "XAGUSD": "https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63539be1e374abb39ad290f82e063e686dd09b/svg/color/xag.svg",
    "BTCUSD": "https://cdn.simpleicons.org/bitcoin/F7931A",
    "ETHUSD": "https://cdn.simpleicons.org/ethereum/FFFFFF",
    "WTI": "https://www.svgrepo.com/show/381938/barrel-oil.svg",
    
    # Indices
    "NIFTY50": "https://companiesmarketcap.com/img/company-logos/64/NSE.png",
    "SENSEX": "https://companiesmarketcap.com/img/company-logos/64/BSE.png",

    # US Mega Caps & Tech (White or bright logos for black boxes)
    "AAPL": "https://cdn.simpleicons.org/apple/FFFFFF",
    "NVDA": "https://cdn.simpleicons.org/nvidia/76B900",
    "TSLA": "https://cdn.simpleicons.org/tesla/E82127",
    "MSFT": "https://cdn.simpleicons.org/microsoft/00A4EF",
    "GOOGL": "https://cdn.simpleicons.org/google/4285F4",
    "AMZN": "https://cdn.simpleicons.org/amazon/FF9900",
    "AMD": "https://cdn.simpleicons.org/amd/ED1C24",
    "META": "https://cdn.simpleicons.org/meta/0081FB",
    "NFLX": "https://cdn.simpleicons.org/netflix/E50914",
    "JPM": "https://cdn.simpleicons.org/jpmorgan/005A9C",
    "COIN": "https://cdn.simpleicons.org/coinbase/0052FF",
    "XOM": "https://www.google.com/s2/favicons?domain=exxonmobil.com&sz=128",
    "PLTR": "https://cdn.simpleicons.org/palantir/FFFFFF",
    "KO": "https://cdn.simpleicons.org/cocacola/F40009",
    "DIS": "https://cdn.simpleicons.org/waltdisneystudios/FFFFFF",
    "BRK.B": "https://www.google.com/s2/favicons?domain=berkshirehathaway.com&sz=128",

    # Global Equities
    "TSM": "https://cdn.simpleicons.org/tsmc/E4002B",
    "005930.KS": "https://cdn.simpleicons.org/samsung/1428A0",
    "0700.HK": "https://cdn.simpleicons.org/tencentqq/12B7F5",
    "BABA": "https://cdn.simpleicons.org/alibaba/FF6A00",
    "TM": "https://cdn.simpleicons.org/toyota/EB0A1E",
    "SONY": "https://cdn.simpleicons.org/sony/FFFFFF",
    "ASML": "https://cdn.simpleicons.org/asml/001464",
    "MC.PA": "https://cdn.simpleicons.org/lvmh/FFFFFF",
    "NTDOY": "https://cdn.simpleicons.org/nintendo/E60012",
    "SAP": "https://cdn.simpleicons.org/sap/008FD3",
    "SHEL": "https://cdn.simpleicons.org/shell/FBCE07",
    "AIR.PA": "https://cdn.simpleicons.org/airbus/00205B",

    # Indian Equities
    "RELIANCE": "https://www.google.com/s2/favicons?domain=ril.com&sz=128",
    "HDFCBANK": "https://www.google.com/s2/favicons?domain=hdfcbank.com&sz=128",
    "TCS": "https://www.google.com/s2/favicons?domain=tcs.com&sz=128",
    "ICICIBANK": "https://www.google.com/s2/favicons?domain=icicibank.com&sz=128",
    "INFY": "https://cdn.simpleicons.org/infosys/007CC3",
    "ADANIENT": "https://www.google.com/s2/favicons?domain=adani.com&sz=128",
    "ZOMATO": "https://www.google.com/s2/favicons?domain=zomato.com&sz=128",
    "BHARTIARTL": "https://www.google.com/s2/favicons?domain=airtel.in&sz=128",
    "SBIN": "https://www.google.com/s2/favicons?domain=onlinesbi.sbi&sz=128",
    "ITC": "https://www.google.com/s2/favicons?domain=itcportal.com&sz=128",
    "LT": "https://www.google.com/s2/favicons?domain=larsentoubro.com&sz=128"
}

for s in stocks:
    ticker = s["ticker"]
    if ticker in LOGOS:
        s["logo_url"] = LOGOS[ticker]

with open(stocks_file, "w") as f:
    json.dump(stocks, f, indent=2)

print("Updated logos for black sharp-edged boxes!")
