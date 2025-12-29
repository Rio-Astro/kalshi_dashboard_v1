import requests
import json
from datetime import datetime
import time

def fetch_kalshi_markets():
    """Fetches live market data from Kalshi API"""
    url = 'https://api.elections.kalshi.com/trade-api/v2/markets?limit=100&min_created_ts=0'
    
    try:
        response = requests.get(url)
        response.raise_for_status()
        data = response.json()
        return data.get('markets', [])  # Kalshi wraps markets in a 'markets' key
    except requests.exceptions.RequestException as e:
        print(f"Error fetching data: {e}")
        return []

def parse_and_display(markets):
    """Parse and display markets in table format"""
    if not markets:
        print("No markets found")
        return
    
    headers = ["Ticker", "Title", "Yes Ask", "Volume", "Close Time"]
    row_format = "{:<40} | {:<60} | {:<10} | {:<10} | {:<20}"
    
    print("\n" + "=" * 150)
    print(row_format.format(*headers))
    print("-" * 150)
    
    for market in markets:
        ticker = market.get("ticker", "N/A")
        title = market.get("title", "N/A")
        yes_ask_dollars = market.get("yes_ask_dollars", "N/A")
        volume = market.get("volume", 0)
        close_time_raw = market.get("close_time", "N/A")
        
        close_time = close_time_raw
        if close_time_raw != "N/A":
            try:
                dt = datetime.fromisoformat(close_time_raw.replace("Z", "+00:00"))
                close_time = dt.strftime("%Y-%m-%d %H:%M")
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
    print("Fetching live Kalshi markets...")
    markets = fetch_kalshi_markets()
    parse_and_display(markets)
    
    # Auto-refresh every 30 seconds
    print("\nRefreshing every 30 seconds (Ctrl+C to stop)...")
    while True:
        time.sleep(30)
        markets = fetch_kalshi_markets()
        parse_and_display(markets)