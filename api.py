from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import requests
from datetime import datetime
import time
import base64
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.backends import default_backend
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.exceptions import InvalidSignature

import os

app = FastAPI()

# Enable CORS for the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Authentication Configuration
ACCESS_KEY = os.getenv('KALSHI_ACCESS_KEY', '067f73cc-abcf-4570-9ece-0b61d51ef14f')
PRIVATE_KEY_PATH = os.getenv('KALSHI_PRIVATE_KEY_PATH', 'kalshi-key-2.key')
BASE_URL_DEMO = 'https://demo-api.kalshi.co'

def load_private_key_from_file(file_path):
    with open(file_path, "rb") as key_file:
        private_key = serialization.load_pem_private_key(
            key_file.read(),
            password=None,
            backend=default_backend()
        )
    return private_key

def sign_pss_text(private_key: rsa.RSAPrivateKey, text: str) -> str:
    message = text.encode('utf-8')
    try:
        signature = private_key.sign(
            message,
            padding.PSS(
                mgf=padding.MGF1(hashes.SHA256()),
                salt_length=padding.PSS.DIGEST_LENGTH
            ),
            hashes.SHA256()
        )
        return base64.b64encode(signature).decode('utf-8')
    except InvalidSignature as e:
        raise ValueError("RSA sign PSS failed") from e

# Initialize Private Key
try:
    KALSHI_PRIVATE_KEY = load_private_key_from_file(PRIVATE_KEY_PATH)
except Exception as e:
    print(f"FAILED TO LOAD PRIVATE KEY: {e}")
    KALSHI_PRIVATE_KEY = None

# In-memory state for Whale Tracking
volume_history = {} # {ticker: last_volume}
whale_alerts = []   # [{ticker, title, time, vol_change, price}]

WHALE_THRESHOLD = 100 # Change > 100 volume for testing

# Caching for detailed market data (10s TTL)
detail_cache = {} # {key: (timestamp, data)}
CACHE_TTL = 10

# Global Search Cache (5m TTL)
global_search_cache = {
    "markets": [],
    "last_updated": 0
}
GLOBAL_CACHE_TTL = 300

def get_authenticated_headers(method, path):
    """Generates authentication headers for Kalshi API"""
    if not KALSHI_PRIVATE_KEY:
        return {}
    
    timestampt_str = str(int(time.time() * 1000))
    path_without_query = path.split('?')[0]
    msg_string = timestampt_str + method + path_without_query
    sig = sign_pss_text(KALSHI_PRIVATE_KEY, msg_string)

    return {
        'KALSHI-ACCESS-KEY': ACCESS_KEY,
        'KALSHI-ACCESS-SIGNATURE': sig,
        'KALSHI-ACCESS-TIMESTAMP': timestampt_str
    }

def fetch_kalshi_markets():
    """Fetches live market data from Kalshi API (Public)"""
    url = 'https://api.elections.kalshi.com/trade-api/v2/markets?limit=100&min_created_ts=0'
    
    try:
        response = requests.get(url)
        response.raise_for_status()
        data = response.json()
        return data.get('markets', [])
    except Exception as e:
        print(f"Error fetching data: {e}")
        return []

def detect_whales(markets):
    global whale_alerts
    current_time = datetime.now().strftime("%H:%M:%S")
    
    for market in markets:
        ticker = market.get("ticker")
        title = market.get("title")
        current_vol = market.get("volume", 0)
        price = market.get("yes_ask_dollars", "0.00")
        
        if ticker in volume_history:
            prev_vol = volume_history[ticker]
            vol_change = current_vol - prev_vol
            
            if vol_change >= WHALE_THRESHOLD:
                alert = {
                    "ticker": ticker,
                    "title": title,
                    "time": current_time,
                    "vol_change": vol_change,
                    "price": price,
                    "timestamp": time.time()
                }
                # Prepend to alerts list
                whale_alerts.insert(0, alert)
                # Keep only last hour (or last 50 alerts)
                whale_alerts = whale_alerts[:50]
                print(f"WHALE DETECTED: {ticker} (+{vol_change})")
        
        # Update history
        volume_history[ticker] = current_vol

@app.get("/api/markets")
async def get_markets():
    markets = fetch_kalshi_markets()
    detect_whales(markets)
    
    formatted_markets = []
    for market in markets:
        close_time_raw = market.get("close_time", "N/A")
        close_time = close_time_raw
        if close_time_raw != "N/A":
            try:
                dt = datetime.fromisoformat(close_time_raw.replace("Z", "+00:00"))
                close_time = dt.strftime("%Y-%m-%d %H:%M")
            except ValueError:
                pass
                
        formatted_markets.append({
            "ticker": market.get("ticker", "N/A"),
            "title": market.get("title", "N/A"),
            "yes_ask": market.get("yes_ask_dollars", "0.00"),
            "volume": market.get("volume", 0),
            "close_time": close_time
        })
        
    return formatted_markets

@app.get("/api/whales")
async def get_whales():
    now = time.time()
    return [a for a in whale_alerts if now - a["timestamp"] < 3600]

@app.get("/api/search")
async def search_markets(q: str = ""):
    now = time.time()
    
    # Update global cache if expired
    if now - global_search_cache["last_updated"] > GLOBAL_CACHE_TTL:
        print("UPDATING GLOBAL SEARCH CACHE...")
        # Fetch up to 1000 active markets
        url = 'https://api.elections.kalshi.com/trade-api/v2/markets?limit=1000&status=open'
        try:
            response = requests.get(url)
            response.raise_for_status()
            data = response.json()
            global_search_cache["markets"] = data.get('markets', [])
            global_search_cache["last_updated"] = now
        except Exception as e:
            print(f"FAILED TO UPDATE SEARCH CACHE: {e}")
            # Fallback to current memory if fetch fails
            pass

    query = q.lower()
    if not query:
        return []

    results = []
    for m in global_search_cache["markets"]:
        ticker = m.get("ticker", "").lower()
        title = m.get("title", "").lower()
        subtitle = m.get("subtitle", "").lower()
        
        if query in ticker or query in title or query in subtitle:
            results.append({
                "ticker": m.get("ticker"),
                "title": m.get("title"),
                "yes_ask": m.get("yes_ask_dollars", "0.00"),
                "volume": m.get("volume", 0)
            })
            
            if len(results) >= 20: # Limit result count
                break
                
    return results

@app.get("/api/markets/{ticker}")
async def get_market_detail(ticker: str):
    cache_key = f"detail_{ticker}"
    now = time.time()
    if cache_key in detail_cache:
        ts, data = detail_cache[cache_key]
        if now - ts < CACHE_TTL:
            return data

    path = f"/trade-api/v2/markets/{ticker}"
    headers = get_authenticated_headers("GET", path)
    
    try:
        response = requests.get(f"https://api.elections.kalshi.com{path}", headers=headers)
        response.raise_for_status()
        data = response.json()
        detail_cache[cache_key] = (now, data)
        return data
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/markets/{ticker}/orderbook")
async def get_orderbook(ticker: str):
    cache_key = f"orderbook_{ticker}"
    now = time.time()
    if cache_key in detail_cache:
        ts, data = detail_cache[cache_key]
        if now - ts < CACHE_TTL:
            return data

    path = f"/trade-api/v2/markets/{ticker}/orderbook"
    headers = get_authenticated_headers("GET", path)
    
    try:
        response = requests.get(f"https://api.elections.kalshi.com{path}", headers=headers)
        response.raise_for_status()
        data = response.json()
        detail_cache[cache_key] = (now, data)
        return data
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/balance")
async def get_balance():
    if not KALSHI_PRIVATE_KEY:
        return {"error": "Private key not loaded"}

    path = '/trade-api/v2/portfolio/balance'
    headers = get_authenticated_headers("GET", path)

    try:
        response = requests.get(BASE_URL_DEMO + path, headers=headers)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
