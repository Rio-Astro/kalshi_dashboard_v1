import requests
import time
import base64
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.backends import default_backend
from cryptography.hazmat.primitives.asymmetric import padding, rsa

ACCESS_KEY = '067f73cc-abcf-4570-9ece-0b61d51ef14f'
PRIVATE_KEY_PATH = 'kalshi-key-2.key'

def load_private_key(file_path):
    with open(file_path, "rb") as key_file:
        return serialization.load_pem_private_key(key_file.read(), password=None, backend=default_backend())

def sign_pss(private_key, text):
    message = text.encode('utf-8')
    signature = private_key.sign(
        message,
        padding.PSS(mgf=padding.MGF1(hashes.SHA256()), salt_length=padding.PSS.DIGEST_LENGTH),
        hashes.SHA256()
    )
    return base64.b64encode(signature).decode('utf-8')

def get_headers(method, path, private_key):
    ts = str(int(time.time() * 1000))
    path_clean = path.split('?')[0]
    sig = sign_pss(private_key, ts + method + path_clean)
    return {
        'KALSHI-ACCESS-KEY': ACCESS_KEY,
        'KALSHI-ACCESS-SIGNATURE': sig,
        'KALSHI-ACCESS-TIMESTAMP': ts
    }

key = load_private_key(PRIVATE_KEY_PATH)

# Tickers from whale alerts
tickers = [
    "KXMVENFLSINGLEGAME-S2025BCE584CFBE6-BF24B7127BF",
    "KXMVESPORTSMULTIGAMEEXTENDED-S2025B2AC3EC05E7-52594BB9833",
    "KXMVESPORTSMULTIGAMEEXTENDED-S20256C022F1379D-48A0A90EE26"
]

for ticker in tickers:
    path = f"/trade-api/v2/markets/{ticker}/orderbook"
    
    print(f"--- TICKER: {ticker} ---")
    try:
        # Try prod elections api
        url_prod = f"https://api.elections.kalshi.com{path}"
        headers = get_headers("GET", path, key)
        resp = requests.get(url_prod, headers=headers)
        print(f"PROD Body: {resp.text}")
        
    except Exception as e:
        print(f"Error: {e}")
