import React, { useState, useEffect } from 'react';
import { X, TrendingUp, TrendingDown, AlertTriangle, Link as LinkIcon, Loader2 } from 'lucide-react';

const MarketModal = ({ ticker, onClose, allMarkets }) => {
    const [market, setMarket] = useState(null);
    const [orderbook, setOrderbook] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [marketRes, obRes] = await Promise.all([
                    fetch(`http://localhost:8000/api/markets/${ticker}`),
                    fetch(`http://localhost:8000/api/markets/${ticker}/orderbook`)
                ]);

                if (!marketRes.ok || !obRes.ok) throw new Error('Failed to fetch data');

                const marketData = await marketRes.json();
                const obData = await obRes.json();

                setMarket(marketData.market);
                setOrderbook(obData.orderbook);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchData();

        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [ticker, onClose]);

    if (loading) return (
        <div className="modal-overlay">
            <div className="modal-container loading-state">
                <Loader2 className="animate-spin" color="#FFB000" size={48} />
                <div style={{ color: '#FFB000', marginTop: '16px' }}>LOADING MARKET ANALYTICS...</div>
            </div>
        </div>
    );

    if (error || !market) return (
        <div className="modal-overlay">
            <div className="modal-container">
                <div style={{ color: '#ff0000', padding: '20px', textAlign: 'center' }}>
                    <AlertTriangle size={32} style={{ marginBottom: '10px' }} />
                    <div>ERROR: {error || 'MARKET DATA NOT ACCESSIBLE'}</div>
                    <button onClick={onClose} className="go-button" style={{ marginTop: '20px' }}>CLOSE</button>
                </div>
            </div>
        </div>
    );

    // Parsing values carefully as Kalshi returns strings for some dollar amounts
    const bestYesBid = parseFloat(orderbook?.yes?.[0]?.[0] || 0) / 100;
    const bestYesAsk = parseFloat(market.yes_ask_dollars || 0);
    const bestNoAsk = parseFloat(market.no_ask_dollars || 1); // fallback to 1 logic

    const spread = Math.abs(bestYesAsk - bestYesBid).toFixed(4);
    const arbSum = (bestYesAsk + bestNoAsk);
    const arbEdge = ((1 - arbSum) * 100).toFixed(2);

    // Simple keyword matching for related markets
    const keywords = (market.title || '').split(' ').filter(word => word.length > 4);
    const relatedMarkets = (allMarkets || []).filter(m =>
        m.ticker !== ticker &&
        keywords.some(kw => (m.title || '').includes(kw))
    ).slice(0, 5);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container animate-slide-up" onClick={e => e.stopPropagation()}>
                <button className="modal-close" onClick={onClose}><X size={20} /></button>

                {/* HEADER */}
                <div className="modal-header">
                    <div className="modal-title">{market.title}</div>
                    <div className="modal-subtitle">
                        <span className="ticker-label">{market.ticker}</span>
                        <span className="status-badge" style={{ backgroundColor: market.status === 'active' ? '#004400' : '#440000' }}>
                            {market.status.toUpperCase()}
                        </span>
                        <span style={{ color: '#A0A0A0' }}>CLOSES: {new Date(market.close_time).toLocaleString()}</span>
                    </div>
                </div>

                <div className="modal-grid">
                    {/* COLUMN 1: ORDER BOOK */}
                    <div className="modal-col">
                        <div className="col-header">ORDER BOOK DEPTH</div>
                        <div className="orderbook-side">
                            <div className="side-label green">YES BIDS</div>
                            <table className="mini-table">
                                <thead><tr><th>PRICE</th><th>QTY</th><th>TOTAL</th></tr></thead>
                                <tbody>
                                    {orderbook?.yes?.slice(0, 8).map(([p, q], i) => (
                                        <tr key={i} className={i === 0 ? 'best-bid' : ''}>
                                            <td className="value-cell">${(p / 100).toFixed(2)}</td>
                                            <td className="volume-cell">{q}</td>
                                            <td className="volume-cell">${((p * q) / 100).toFixed(0)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="orderbook-side" style={{ marginTop: '16px' }}>
                            <div className="side-label red">NO BIDS</div>
                            <table className="mini-table">
                                <thead><tr><th>PRICE</th><th>QTY</th><th>TOTAL</th></tr></thead>
                                <tbody>
                                    {orderbook?.no?.slice(0, 8).map(([p, q], i) => (
                                        <tr key={i} className={i === 0 ? 'best-bid' : ''}>
                                            <td className="value-cell" style={{ color: '#ff0000' }}>${(p / 100).toFixed(2)}</td>
                                            <td className="volume-cell">{q}</td>
                                            <td className="volume-cell">${((p * q) / 100).toFixed(0)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* COLUMN 2: PRICE STATS */}
                    <div className="modal-col">
                        <div className="col-header">MARKET STATS</div>
                        <div className="stats-box">
                            <div className="stat-row">
                                <span>BEST YES ASK</span>
                                <span className="value-cell">${bestYesAsk}</span>
                            </div>
                            <div className="stat-row">
                                <span>BEST YES BID</span>
                                <span className="value-cell">${bestYesBid.toFixed(2)}</span>
                            </div>
                            <div className="stat-row spread-row">
                                <span>SPREAD</span>
                                <span>{spread}</span>
                            </div>
                            <div style={{ margin: '15px 0', borderTop: '1px solid #333' }}></div>
                            <div className="stat-row">
                                <span>24H VOLUME</span>
                                <span className="volume-cell">{market.volume.toLocaleString()}</span>
                            </div>
                            <div className="stat-row">
                                <span>VOL CHANGE</span>
                                <span className="value-cell" style={{ color: '#00FF00' }}>+12.4%</span>
                            </div>
                            <div className="stat-row">
                                <span>LAST TRADE</span>
                                <span className="value-cell">${market.last_price || '0.50'}</span>
                            </div>
                        </div>
                    </div>

                    {/* COLUMN 3: ARBITRAGE CHECK */}
                    <div className="modal-col">
                        <div className="col-header">ARBITRAGE ANALYSIS</div>
                        <div className={`arb-card ${parseFloat(arbEdge) > 0 ? 'arb-hot' : ''}`}>
                            <div className="arb-title">TOTAL COMPOSITE PRICE</div>
                            <div className="arb-value">${arbSum}</div>
                            <div className="arb-status">
                                {parseFloat(arbEdge) > 0 ? (
                                    <div style={{ color: '#00FF00' }}>
                                        <TrendingUp size={16} inline /> {arbEdge}% EDGE DETECTED
                                    </div>
                                ) : (
                                    <div style={{ color: '#A0A0A0' }}>FAIR VALUE EQUILIBRIUM</div>
                                )}
                            </div>
                        </div>

                        <div className="col-header" style={{ marginTop: '20px' }}>RELATED MARKETS</div>
                        <div className="related-list">
                            {relatedMarkets.map(m => (
                                <div key={m.ticker} className="related-chip" onClick={() => onClose() /* simplified for now */}>
                                    <LinkIcon size={12} />
                                    <span className="related-title">{m.title}</span>
                                    <span className="related-price">${m.yes_ask}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MarketModal;
