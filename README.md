# Kalshi Terminal: Advanced Analytics & Discovery Dashboard

A professional, high-performance web dashboard for the Kalshi prediction market platform, designed with a Bloomberg Terminal aesthetic. It provides real-time market data, advanced orderbook analytics, whale tracking, and global market discovery.

![Terminal Dashboard](screenshots/overview.png)

## 🚀 Key Features

### 1. Real-Time Market Dashboard
- **Bloomberg Aesthetic**: High-contrast, monospace interface optimized for data density and professional use.
- **Smart Money Tracker (Whale Watch)**: Monitors large volume changes in real-time to alert users of "Smart Money" moves.
- **Dynamic Updates**: Polls the Kalshi API every 30 seconds for the freshest market data.

### 2. Market Deep Dive & Orderbook Analysis
- **Full Orderbook Depth**: Visualizes bid/ask queues for both "Yes" and "No" contracts.
- **Composite Market Spread**: Calculates the true arbitrage-adjusted spread (`Yes Ask + No Ask - 1`).
- **Market Maker Opportunity UI**: Automatically detects low-liquidity markets and prompts users to capture the spread.

![Deep Dive View](screenshots/deep_dive.png)

### 3. Advanced Arbitrage Scanner
- **Risk-Free Profit Detection**: Identifies markets where the sum of Yes/No contracts is less than $1.00.
- **Profit Calculator**: Displays risk-free profit per $1,000 deployed.
- **Annualized Returns**: Automatically calculates the annualized ROI based on the time to settlement.

### 4. Global Event Search
- **Platform-Wide Discovery**: Search across all 1,000+ active Kalshi markets instantly.
- **Intelligent Caching**: Background caching on the FastAPI server ensures sub-millisecond search responses.

![Global Search](screenshots/global_search.png)

### 5. Responsive Design
- Supports split-screen and half-screen multitasking with a vertically stacking grid layout.
- Optimized for professional workstations and narrow viewports.

![Mobile Responsiveness](screenshots/responsive_mobile.png)

---

## 🛠 Tech Stack

- **Frontend**: React (Vite), Lucide Icons, Vanilla CSS
- **Backend**: FastAPI (Python), Requests, Uvicorn
- **API**: Kalshi Trade API v2 (with RSA PSS Authentication)
- **Styling**: Bloomberg Design System (Custom CSS)

---

## ⚙️ Installation & Setup

### Prerequisites
- Node.js & npm
- Python 3.8+
- Kalshi API Credentials (Access Key + RSA Private Key)

### Backend Setup
1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/kalshi-terminal.git
   cd kalshi-terminal
   ```
2. Create and activate a virtual environment:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install fastapi uvicorn requests cryptography
   ```
4. Configure your environment:
   - Create a `.env` file (see [Security](#-security--authentication) below).
   - Place your `kalshi-key-2.key` in the root directory.
5. Start the server:
   ```bash
   python api.py
   ```

### Frontend Setup
1. Navigate to the dashboard directory:
   ```bash
   cd dashboard
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```

---

## 📖 How to Use

1. **Discovery**: Use the **GLOBAL SEARCH <GO>** input at the top to find any event by keyword (e.g., "Apple", "Elections", "Fed").
2. **Analysis**: Click on any market ticker to enter the **Market Deep Dive**.
3. **Arbitrage**: Look for the "⚠️ DETECTED" badge on the Arbitrage Scanner card in the Deep Dive view.
4. **Monitoring**: Keep an eye on the **Whale Tracker** panel on the right of the main dashboard for sudden spikes in trading volume.
5. **Market Making**: If the Order Book Depth shows "NO LIQUIDITY", use the **[PLACE LIMIT ORDER]** button to capitalize on the spread.

---

## 🔒 Security & Authentication
The terminal uses secure RSA-PSS signing for all authenticated requests to the Kalshi API. 

> [!IMPORTANT]
> **Never commit your private key or access key to GitHub.**

### Environment Variables
Modify your `.env` or set environment variables before running:
```bash
export KALSHI_ACCESS_KEY='your-access-key-uuid'
export KALSHI_PRIVATE_KEY_PATH='path/to/your/key.key'
```

The project includes a `.gitignore` that is pre-configured to exclude `.key`, `.log`, and `.env` files.

---

## 🏷 GitHub Tags/Topics
`prediction-markets` `kalshi-api` `bloomberg-terminal` `financial-dashboard` `arbitrage-scanner` `whale-tracker` `react-fastapi` `data-visualization`

## 📄 License
This project is for educational and analytical purposes. Trade at your own risk.
