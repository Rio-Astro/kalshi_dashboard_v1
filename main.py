import json
from datetime import datetime

def parse_kalshi_markets(data):
    """
    Parses Kalshi market JSON data and prints selected fields in a readable format.
    """
    if isinstance(data, str):
        try:
            markets = json.loads(data)
        except json.JSONDecodeError as e:
            print(f"Error decoding JSON: {e}")
            return
    else:
        markets = data

    # Headers for the table
    headers = ["Ticker", "Title", "Yes Ask", "Volume", "Close Time"]
    row_format = "{:<40} | {:<60} | {:<10} | {:<10} | {:<20}"
    
    print("\n" + "=" * 150)
    print(row_format.format(*headers))
    print("-" * 150)

    for market in markets:
        ticker = market.get("ticker", "N/A")
        title = market.get("title", "N/A")
        
        # yes_ask is often in cents, formatting it to dollars if possible
        yes_ask_raw = market.get("yes_ask", 0)
        yes_ask_dollars = market.get("yes_ask_dollars", "N/A")
        
        volume = market.get("volume", 0)
        close_time_raw = market.get("close_time", "N/A")
        
        # Format close_time if it's a string
        close_time = close_time_raw
        if close_time_raw != "N/A":
            try:
                dt = datetime.fromisoformat(close_time_raw.replace("Z", "+00:00"))
                close_time = dt.strftime("%Y-%m-%d %H:%M:%S")
            except ValueError:
                pass

        print(row_format.format(
            str(ticker)[:38], 
            str(title)[:58], 
            str(yes_ask_dollars), 
            str(volume), 
            str(close_time)
        ))
    
    print("=" * 150 + "\n")

if __name__ == "__main__":
    # Sample data from the terminal buffer
    sample_json = """
    [
        {
            "ticker": "KXMVESPORTSMULTIGAMEEXTENDED-S20257C5BDAB9C8B-C40774A3EBA",
            "title": "yes Caleb Williams: 275+,yes Brock Purdy: 275+,yes Colston Loveland: 30+,yes DJ Moore: 60+,yes Christian McCaffrey: 70+,yes Jauan Jennings: 50+,yes Caleb Williams: 10+",
            "yes_ask": 0,
            "yes_ask_dollars": "0.0000",
            "volume": 0,
            "close_time": "2026-01-12T01:20:00Z"
        },
        {
            "ticker": "KXMVENFLSINGLEGAME-S20255C2DF9E3F06-930B4861C8D",
            "title": "yes Christian McCaffrey,yes Brock Purdy: 200+,yes Jauan Jennings: 3+,yes Kyle Monangai: 40+",
            "yes_ask": 12,
            "yes_ask_dollars": "0.1250",
            "volume": 0,
            "close_time": "2026-01-12T01:20:00Z"
        }
    ]
    """
    parse_kalshi_markets(sample_json)
