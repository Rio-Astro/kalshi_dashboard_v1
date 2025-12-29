import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { Activity, Search, Wifi, Clock, ArrowUpRight, TrendingUp, Zap } from 'lucide-react';
import './App.css';
import MarketPage from './MarketPage';

function Dashboard({ markets, whales, loading, lastUpdate, searchTerm, setSearchTerm, searchResults, isSearching }) {
  const navigate = useNavigate();

  const filteredMarkets = markets.filter(m =>
    m.ticker.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleWhaleClick = (ticker) => {
    navigate(`/market/${ticker}`);
  };

  return (
    <div className="terminal-container">
      {/* Command Bar */}
      <header className="command-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <TrendingUp size={20} color="#FFB000" />
          <span style={{ color: '#FFB000', fontWeight: 'bold' }}>KALSHI <span style={{ color: '#FFF' }}>LIVE</span></span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', position: 'relative' }}>
          <input
            type="text"
            className="command-input"
            placeholder="GLOBAL SEARCH <GO>"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button className="go-button" onClick={() => setSearchTerm('')}>X</button>

          {/* Search Results Dropdown */}
          {searchTerm && searchResults.length > 0 && (
            <div className="search-dropdown animate-slide-up">
              <div className="dropdown-header">GLOBAL RESULTS ({searchResults.length})</div>
              {searchResults.map(result => (
                <div
                  key={result.ticker}
                  className="search-result-item"
                  onClick={() => {
                    navigate(`/market/${result.ticker}`);
                    setSearchTerm('');
                  }}
                >
                  <div className="result-main">
                    <span className="result-ticker">{result.ticker}</span>
                    <span className="result-title">{result.title}</span>
                  </div>
                  <div className="result-meta">
                    <span className="result-price">${result.yes_ask}</span>
                    <span className="result-vol">{result.volume.toLocaleString()} VOL</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          {searchTerm && searchResults.length === 0 && !loading && searchTerm.length > 1 && (
            <div className="search-dropdown" style={{ padding: '10px', color: '#555', fontSize: '11px' }}>
              NO GLOBAL RESULTS FOUND
            </div>
          )}
        </div>

        <div style={{ flex: 1 }}></div>

        <div style={{ display: 'flex', gap: '20px', fontSize: '11px', color: '#A0A0A0' }}>
          <span>NEWS &gt; EXTREME VOLATILITY IN ELECTION MARKETS</span>
          <span>WHALE WATCH ACTIVE</span>
        </div>
      </header>

      <div className="main-layout">
        {/* Market Grid */}
        <main className="market-grid-container">
          {loading ? (
            <div style={{ padding: '20px', color: '#FFB000' }}>INITIALIZING TERMINAL...</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th style={{ width: '40px' }}></th>
                  <th style={{ width: '250px' }}>Ticker</th>
                  <th>Title</th>
                  <th style={{ width: '100px', textAlign: 'right' }}>Yes Ask</th>
                  <th style={{ width: '100px', textAlign: 'right' }}>Volume</th>
                  <th style={{ width: '150px' }}>Close Time</th>
                </tr>
              </thead>
              <tbody>
                {filteredMarkets.map((market, idx) => (
                  <tr key={market.ticker}>
                    <td style={{ textAlign: 'center' }}>
                      <ArrowUpRight size={14} color="#00FF00" />
                    </td>
                    <td className="ticker-cell" onClick={() => navigate(`/market/${market.ticker}`)} style={{ cursor: 'pointer' }}>
                      {market.ticker}
                    </td>
                    <td className="title-cell">{market.title}</td>
                    <td className="value-cell">${market.yes_ask}</td>
                    <td className="volume-cell">{market.volume.toLocaleString()}</td>
                    <td className="time-cell">{market.close_time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </main>

        {/* Whale Tracker Panel */}
        <aside className="whale-panel">
          <div className="whale-header">
            <Zap size={14} fill="#FFB000" />
            WHALE TRACKER (SMART MONEY)
          </div>
          <div className="whale-list">
            {whales.length === 0 ? (
              <div style={{ color: '#A0A0A0', fontSize: '11px', padding: '10px' }}>
                SCANNING FOR SMART MONEY MOVES...
              </div>
            ) : (
              whales.map((whale, idx) => (
                <div
                  key={`${whale.ticker}-${whale.timestamp}`}
                  className={`whale-alert ${idx === 0 ? 'new-alert' : ''}`}
                  onClick={() => handleWhaleClick(whale.ticker)}
                >
                  <div>
                    <span className="whale-ticker">{whale.ticker}</span>
                    <span className="whale-time">{whale.time}</span>
                  </div>
                  <div className="whale-title">{whale.title}</div>
                  <div className="whale-stats">
                    <span className="whale-change">VOL: +{whale.vol_change}</span>
                    <span className="whale-price">PRICE: ${whale.price}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>

      {/* Status Bar */}
      <footer className="status-bar">
        <div className="status-indicator">
          <div className="dot"></div>
          <span>CONNECTED TO KALSHI REAL-TIME FEED</span>
        </div>
        <div>DATA AS Of {lastUpdate} | REFRESH RATE: 30s | (C) 2025 KALSHI ANALYTICS</div>
      </footer>
    </div>
  );
}

function App() {
  const [markets, setMarkets] = useState([]);
  const [whales, setWhales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date().toLocaleTimeString());
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const fetchMarkets = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/markets');
      if (!response.ok) throw new Error('Network response was not ok');
      const data = await response.json();
      setMarkets(data);
      setLastUpdate(new Date().toLocaleTimeString());
      setLoading(false);
    } catch (error) {
      console.error('Error fetching markets:', error);
    }
  };

  const fetchWhales = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/whales');
      if (!response.ok) throw new Error('Network response was not ok');
      const data = await response.json();
      setWhales(data);
    } catch (error) {
      console.error('Error fetching whales:', error);
    }
  };

  useEffect(() => {
    fetchMarkets();
    fetchWhales();
    const interval = setInterval(() => {
      fetchMarkets();
      fetchWhales();
    }, 30000); // 30s refresh
    return () => clearInterval(interval);
  }, []);

  // Global Search Effect
  useEffect(() => {
    if (searchTerm.length < 2) {
      setSearchResults([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setIsSearching(true);
      try {
        const response = await fetch(`http://localhost:8000/api/search?q=${encodeURIComponent(searchTerm)}`);
        if (!response.ok) throw new Error('Search failed');
        const data = await response.json();
        setSearchResults(data);
      } catch (error) {
        console.error('Global search error:', error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  return (
    <Routes>
      <Route path="/" element={
        <Dashboard
          markets={markets}
          whales={whales}
          loading={loading}
          lastUpdate={lastUpdate}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          searchResults={searchResults}
          isSearching={isSearching}
        />
      } />
      <Route path="/market/:ticker" element={<MarketPage allMarkets={markets} />} />
    </Routes>
  );
}

export default App;
