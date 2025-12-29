import requests

resp = requests.get("https://api.elections.kalshi.com/trade-api/v2/markets?limit=100")
data = resp.json()
markets = data.get('markets', [])

# Find market with volume > 0 and liquidity > 0 if possible
active_markets = [m for m in markets if m.get('volume', 0) > 0]
active_markets.sort(key=lambda x: x.get('volume', 0), reverse=True)

for m in active_markets[:5]:
    print(f"Ticker: {m['ticker']} | Volume: {m['volume']} | Title: {m['title']}")
