import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { X, TrendingUp, TrendingDown, AlertTriangle, Link as LinkIcon, Loader2, ArrowLeft } from 'lucide-react';

const MarketPage = ({ allMarkets }) => {
    const { ticker } = useParams();
    const navigate = useNavigate();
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
            if (e.key === 'Escape') navigate('/');
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [ticker, navigate]);

    if (loading) return (
        <div className="terminal-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div style={{ textAlign: 'center' }}>
                <Loader2 className="animate-spin" color="#FFB000" size={48} />
                <div style={{ color: '#FFB000', marginTop: '16px', fontSize: '14px', fontWeight: 'bold' }}>INITIALIZING DEEP DIVE...</div>
            </div>
        </div>
    );

    if (error || !market) return (
        <div className="terminal-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div style={{ textAlign: 'center', color: '#ff0000', padding: '40px', border: '1px solid #ff0000' }}>
                <AlertTriangle size={48} style={{ marginBottom: '16px' }} />
                <div style={{ fontSize: '18px', fontWeight: 'bold' }}>ERROR: {error || 'MARKET DATA NOT ACCESSIBLE'}</div>
                <button onClick={() => navigate('/')} className="go-button" style={{ marginTop: '24px', padding: '10px 20px' }}>BACK TO TERMINAL [ESC]</button>
            </div>
        </div>
    );

    // Parsing values carefully as Kalshi returns strings for some dollar amounts
    const yesAsk = parseFloat(market.yes_ask_dollars || 0);
    const noAsk = parseFloat(market.no_ask_dollars || 0);

    // Spread is the gap between Yes Ask and the implied Yes Bid (1 - No Ask)
    // Actually, in Kalshi terms, (Yes Ask + No Ask - 1) is the spread.
    const marketSpread = Math.max(0, (yesAsk + noAsk - 1));

    // Implied prices for the dashboard
    const impliedYesBid = Math.max(0, 1 - noAsk);
    const impliedNoBid = Math.max(0, 1 - yesAsk);

    const arbSum = (yesAsk + noAsk);
    const arbEdge = ((1 - arbSum) * 100).toFixed(2);

    // Arbitrage Enhanced Calculations
    const now = new Date();
    const closeDate = new Date(market.close_time);
    const daysToSettlement = Math.max(0.1, (closeDate - now) / (1000 * 60 * 60 * 24));

    // If arbSum < 1, profit is possible. 
    // Example: If Yes Ask is 0.40 and No Ask is 0.50, arbSum = 0.90.
    // Buying both costs $0.90 for a guaranteed $1.00 payout. Profit = $0.10.
    // Return = 0.10 / 0.90 = 11.1%
    const riskFreeReturnPercent = arbSum < 1 ? ((1 / arbSum - 1) * 100).toFixed(2) : 0;
    const riskFreeProfitPer1000 = arbSum < 1 ? ((1 / arbSum - 1) * 1000).toFixed(2) : 0;

    // Annualized return formula: ((total_payout / cost) ^ (365 / days) - 1) * 100
    const annualizedReturn = arbSum < 1 && arbSum > 0 ?
        ((Math.pow(1 / arbSum, 365 / daysToSettlement) - 1) * 100).toFixed(1) : 0;

    // Filter related markets from the allMarkets prop
    const relatedMarkets = (allMarkets || []).filter(m =>
        m.ticker !== ticker &&
        (m.event_ticker === market.event_ticker ||
            (m.title && market.title && m.title.split(' ')[0] === market.title.split(' ')[0]))
    ).slice(0, 8);

    return (
        <div className="terminal-container" style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Header Area */}
            <header className="command-bar" style={{ padding: '10px 20px', borderBottom: '2px solid var(--accent-amber)' }}>
                <button onClick={() => navigate('/')} className="go-button" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ArrowLeft size={16} /> BACK [ESC]
                </button>
                <div style={{ flex: 1, textAlign: 'center', color: 'var(--accent-amber)', fontWeight: 'bold' }}>
                    MARKET DEEP DIVE: {market.ticker}
                </div>
                <div style={{ width: '100px' }}></div>
            </header>

            <div className="main-layout" style={{ overflowY: 'auto', padding: '20px' }}>
                <div style={{ maxWidth: '1400px', margin: '0 auto', width: '100%' }}>

                    {/* TOP TITLE SECTION */}
                    <div className="title-section" style={{ marginBottom: '30px', borderBottom: '1px solid #333', paddingBottom: '15px' }}>
                        <h1 style={{ color: '#FFF', margin: '0 0 10px 0' }}>{market.title}</h1>
                        <div className="meta-info" style={{ display: 'flex', gap: '20px', alignItems: 'center', fontSize: '12px' }}>
                            <span className="ticker-label" style={{ fontSize: '14px' }}>{market.ticker}</span>
                            <span className="status-badge" style={{ backgroundColor: market.status === 'active' ? '#004400' : '#440000', padding: '4px 12px' }}>
                                {market.status.toUpperCase()}
                            </span>
                            <span style={{ color: '#A0A0A0' }}>CLOSE: {new Date(market.close_time).toLocaleString()}</span>
                            <span className="hide-mobile" style={{ color: '#A0A0A0' }}>CREATED: {new Date(market.created_time).toLocaleString()}</span>
                        </div>
                    </div>

                    {/* MAIN GRID */}
                    <div className="modal-grid">

                        {/* COLUMN 1: ORDER BOOK */}
                        <div className="modal-col" style={{ border: '1px solid #222' }}>
                            <div className="col-header">ORDER BOOK DEPTH</div>

                            {!orderbook?.yes?.length && !orderbook?.no?.length ? (
                                <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                                    <div style={{ color: 'var(--accent-amber)', fontSize: '16px', fontWeight: 'bold', letterSpacing: '1px', marginBottom: '15px' }}>
                                        NO LIQUIDITY - MARKET MAKER OPPORTUNITY
                                    </div>
                                    <TrendingUp size={48} style={{ color: 'var(--accent-amber)', marginBottom: '20px', opacity: 0.8 }} />
                                    <div style={{ color: '#A0A0A0', fontSize: '13px', lineHeight: '1.6', maxWidth: '300px', margin: '0 auto 25px' }}>
                                        This market has no active orders. Be the first to place a limit order and earn the spread.
                                    </div>
                                    <button className="go-button" style={{ padding: '12px 24px', width: '100%', fontSize: '13px' }}>
                                        [PLACE LIMIT ORDER]
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="orderbook-side">
                                        <div className="side-label green">YES BIDS (BUYERS)</div>
                                        <table className="mini-table" style={{ fontSize: '13px' }}>
                                            <thead><tr><th>PRICE</th><th>QUANTITY</th><th>VALUE</th></tr></thead>
                                            <tbody>
                                                {orderbook?.yes?.map(([p, q], i) => (
                                                    <tr key={i} className={i === 0 ? 'best-bid' : ''}>
                                                        <td className="value-cell" style={{ color: 'var(--accent-green)' }}>${(p / 100).toFixed(2)}</td>
                                                        <td className="volume-cell" style={{ color: '#FFF' }}>{q}</td>
                                                        <td className="volume-cell" style={{ color: '#A0A0A0' }}>${((p * q) / 100).toLocaleString()}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="orderbook-side" style={{ marginTop: '24px' }}>
                                        <div className="side-label red">NO BIDS (BUYERS)</div>
                                        <table className="mini-table" style={{ fontSize: '13px' }}>
                                            <thead><tr><th>PRICE</th><th>QUANTITY</th><th>VALUE</th></tr></thead>
                                            <tbody>
                                                {orderbook?.no?.map(([p, q], i) => (
                                                    <tr key={i} className={i === 0 ? 'best-bid' : ''}>
                                                        <td className="value-cell" style={{ color: '#ff0000' }}>${(p / 100).toFixed(2)}</td>
                                                        <td className="volume-cell" style={{ color: '#FFF' }}>{q}</td>
                                                        <td className="volume-cell" style={{ color: '#A0A0A0' }}>${((p * q) / 100).toLocaleString()}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* COLUMN 2: PRICE STATS */}
                        <div className="modal-col" style={{ border: '1px solid #222' }}>
                            <div className="col-header">REAL-TIME STATISTICS</div>
                            <div className="stats-box" style={{ gap: '15px' }}>
                                <div className="stat-row" style={{ fontSize: '14px' }}>
                                    <span>BEST YES ASK</span>
                                    <span style={{ color: 'var(--accent-green)' }}>${yesAsk.toFixed(4)}</span>
                                </div>
                                <div className="stat-row" style={{ fontSize: '14px' }}>
                                    <span>BEST NO ASK</span>
                                    <span style={{ color: '#ff4444' }}>${noAsk.toFixed(4)}</span>
                                </div>
                                <div className="stat-row spread-row" style={{ fontSize: '14px', padding: '8px', background: 'rgba(255, 176, 0, 0.05)', border: '1px solid rgba(255, 176, 0, 0.2)' }}>
                                    <span>MARKET SPREAD</span>
                                    <span style={{ color: 'var(--accent-gold)', fontWeight: 'bold' }}>${marketSpread.toFixed(4)}</span>
                                </div>

                                <div style={{ margin: '10px 0', borderTop: '1px solid #333' }}></div>

                                <div className="stat-row" style={{ fontSize: '14px' }}>
                                    <span>TTL VOLUME</span>
                                    <span style={{ color: '#FFF' }}>{market.volume.toLocaleString()}</span>
                                </div>
                                <div className="stat-row" style={{ fontSize: '14px' }}>
                                    <span>24H VOLUME</span>
                                    <span style={{ color: '#FFF' }}>{(market.volume_24h || 0).toLocaleString()}</span>
                                </div>
                                <div className="stat-row" style={{ fontSize: '14px' }}>
                                    <span>OPEN INTEREST</span>
                                    <span style={{ color: 'var(--accent-amber)' }}>{(market.open_interest || 0).toLocaleString()}</span>
                                </div>
                                <div className="stat-row" style={{ fontSize: '14px' }}>
                                    <span>LAST TRADE PRICE</span>
                                    <span style={{ color: 'var(--accent-green)' }}>${market.last_price_dollars || (market.last_price / 100).toFixed(4)}</span>
                                </div>
                            </div>
                        </div>

                        {/* COLUMN 3: ARBITRAGE & RELATED */}
                        <div className="modal-col" style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: 0, background: 'transparent' }}>
                            <div className="modal-inner-col" style={{ flex: '0 0 auto' }}>
                                <div className="col-header">ARBITRAGE SCANNER</div>
                                <div className={`arb-card ${arbSum < 1 ? 'arb-hot' : ''}`} style={{ padding: '20px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                        <div className="arb-title" style={{ fontSize: '12px', color: '#A0A0A0' }}>COMPOSITE (YES + NO)</div>
                                        {arbSum < 1 && <span style={{ color: 'var(--accent-green)', fontSize: '10px', fontWeight: 'bold', border: '1px solid var(--accent-green)', padding: '2px 6px', borderRadius: '3px' }}>⚠️ DETECTED</span>}
                                    </div>

                                    <div className="arb-value" style={{ fontSize: '36px', marginBottom: '20px', color: arbSum < 1 ? 'var(--accent-green)' : '#FFF' }}>
                                        ${arbSum.toFixed(4)}
                                    </div>

                                    {arbSum < 1 ? (
                                        <div style={{ background: 'rgba(0, 255, 0, 0.05)', border: '1px solid rgba(0, 255, 0, 0.2)', padding: '15px' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <span style={{ color: '#A0A0A0' }}>Risk-Free Profit:</span>
                                                    <span style={{ color: 'var(--accent-green)', fontWeight: 'bold' }}>${riskFreeProfitPer1000} per $1k</span>
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <span style={{ color: '#A0A0A0' }}>Time to Settlement:</span>
                                                    <span style={{ color: '#FFF' }}>{Math.ceil(daysToSettlement)} days</span>
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #333', paddingTop: '8px', marginTop: '4px' }}>
                                                    <span style={{ color: 'var(--accent-amber)' }}>Annualized Return:</span>
                                                    <span style={{ color: 'var(--accent-amber)', fontWeight: 'bold', fontSize: '16px' }}>{annualizedReturn}%</span>
                                                </div>
                                            </div>
                                            <button className="go-button" style={{ marginTop: '15px', width: '100%', background: 'var(--accent-green)', color: '#000', fontWeight: 'bold' }}>
                                                [EXECUTE ARBITRAGE]
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="arb-status" style={{ color: '#A0A0A0', fontSize: '12px', textAlign: 'center', padding: '10px' }}>
                                            {arbSum > 1 ? `OVERPRICED: ${(arbSum - 1).toFixed(2)}% EXCESS` : 'PERFECTLY PRICED'}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="modal-inner-col" style={{ border: '1px solid #222', flex: '1', padding: '15px', background: '#000' }}>
                                <div className="col-header">RELATED INSTRUMENTS</div>
                                <div className="related-list">
                                    {relatedMarkets.length === 0 ? (
                                        <div style={{ color: '#555', fontSize: '11px', padding: '10px' }}>NO RELATED MARKETS FOUND</div>
                                    ) : (
                                        relatedMarkets.map(m => (
                                            <div key={m.ticker} className="related-chip" onClick={() => navigate(`/market/${m.ticker}`)} style={{ padding: '12px' }}>
                                                <LinkIcon size={14} />
                                                <span className="related-title" style={{ fontSize: '12px' }}>{m.title}</span>
                                                <span className="related-price">${m.yes_ask}</span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Status Bar */}
            <footer className="status-bar" style={{ padding: '10px 20px' }}>
                <div style={{ display: 'flex', gap: '20px' }}>
                    <span>CONNECTED TO: {market.ticker}</span>
                    <span>SOURCE: KALSHI TRADE-API V2</span>
                </div>
                <div>SECURE AUTHENTICATED SESSION ACTIVE</div>
            </footer>
        </div>
    );
};

export default MarketPage;
