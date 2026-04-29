import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { getPoolContract } from '../utils/contracts';
import { ADDRESSES, TOKEN_SYMBOLS, BLOCK_EXPLORER } from '../config';
import { fetchSwapEvents } from '../utils/events';
import { ExternalLinkIcon } from '../components/Icons';

const RPC_URL = 'https://bsc-testnet-rpc.publicnode.com';

function truncate(addr) {
    if (!addr) return '';
    return `${addr.slice(0, 8)}...${addr.slice(-6)}`;
}

function StatCell({ label, value, sub, delay = 0 }) {
    return (
        <div className="glass-card p-5 animate-fade-in-up group"
            style={{ animationDelay: `${delay}ms` }}>
            <p className="text-[10px] text-gray-500 mb-1.5 uppercase tracking-widest font-medium">{label}</p>
            <p className="text-xl font-bold text-white font-mono group-hover:gradient-text transition-all duration-300">{value}</p>
            {sub && <p className="text-[10px] text-gray-600 mt-1 uppercase tracking-wider">{sub}</p>}
        </div>
    );
}

export default function Explorer() {
    const [reserves, setReserves] = useState({ rA: 0n, rB: 0n, total: 0n, feeNum: 3n, feeDenom: 1000n });
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [eventsLoading, setEventsLoading] = useState(true);

    const fetchData = useCallback(async () => {
        const p = new ethers.JsonRpcProvider(RPC_URL);
        const pool = getPoolContract(p);

        // run both fetches in parallel — neither blocks the other
        const reservesPromise = Promise.all([
            pool.reserveA(), pool.reserveB(), pool.totalliquidity(), pool.fee_num(), pool.fee_denom()
        ]).then(([rA, rB, total, feeNum, feeDenom]) => {
            setReserves({ rA, rB, total, feeNum, feeDenom });
        }).catch(console.error).finally(() => setLoading(false));

        const eventsPromise = fetchSwapEvents(50)
            .then(setEvents)
            .catch(console.error)
            .finally(() => setEventsLoading(false));

        await Promise.all([reservesPromise, eventsPromise]);
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const rate = reserves.rA > 0n && reserves.rB > 0n
        ? (parseFloat(ethers.formatEther(reserves.rB)) / parseFloat(ethers.formatEther(reserves.rA))).toFixed(6)
        : '—';
    const fee = reserves.feeDenom > 0n
        ? ((Number(reserves.feeNum) / Number(reserves.feeDenom)) * 100).toFixed(2)
        : '0.30';

    return (
        <div className="min-h-screen pt-28 pb-16 px-6">
            <div className="max-w-5xl mx-auto">
                <h1 className="text-3xl font-bold text-white mb-1.5 animate-fade-in-up">Explorer</h1>
                <p className="text-gray-500 text-sm mb-8 animate-fade-in-up" style={{ animationDelay: '80ms' }}>
                    Live pool statistics and trade history
                </p>

                {/* Pool stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <StatCell label="Reserve SWPA" value={loading ? '…' : parseFloat(ethers.formatEther(reserves.rA)).toFixed(2)} sub="SWPA" delay={100} />
                    <StatCell label="Reserve SWPB" value={loading ? '…' : parseFloat(ethers.formatEther(reserves.rB)).toFixed(2)} sub="SWPB" delay={180} />
                    <StatCell label="Exchange Rate" value={loading ? '…' : rate} sub="SWPA → SWPB" delay={260} />
                    <StatCell label="Swap Fee" value={`${fee}%`} sub="AMM fee" delay={340} />
                </div>

                {/* Events table */}
                <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
                    <div className="flex items-center justify-between mb-5">
                        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
                            Recent Swaps
                        </h2>
                        {events.length > 0 && (
                            <span className="text-[10px] px-2.5 py-1 rounded-full border border-indigo-500/20 text-indigo-400 font-mono"
                                style={{ background: 'rgba(99,102,241,0.06)' }}>
                                {events.length}
                            </span>
                        )}
                    </div>

                    {eventsLoading ? (
                        <div className="text-center py-16 text-gray-500">
                            <div className="spinner mx-auto mb-4" />
                            <span className="text-sm">Fetching blockchain events…</span>
                        </div>
                    ) : events.length === 0 ? (
                        <div className="text-center py-16 text-gray-600 text-sm">No swap events found yet</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="text-[10px] text-gray-500 border-b border-white/5 uppercase tracking-widest">
                                        <th className="text-left pb-3 font-medium">User</th>
                                        <th className="text-left pb-3 font-medium">Direction</th>
                                        <th className="text-right pb-3 font-medium">Amount In</th>
                                        <th className="text-right pb-3 font-medium">Amount Out</th>
                                        <th className="text-right pb-3 font-medium">Tx</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {events.map((ev, i) => {
                                        const inSym = TOKEN_SYMBOLS[ev.tokenIn] || truncate(ev.tokenIn);
                                        const outSym = TOKEN_SYMBOLS[ev.tokenOut] || truncate(ev.tokenOut);
                                        return (
                                            <tr key={i}
                                                className="border-b border-white/3 hover:bg-indigo-500/3 transition-all duration-200 animate-fade-in"
                                                style={{ animationDelay: `${i * 50}ms` }}>
                                                <td className="py-3.5 font-mono text-indigo-400 text-xs">{truncate(ev.user)}</td>
                                                <td className="py-3.5">
                                                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-indigo-500/15 text-indigo-300 uppercase tracking-wider"
                                                        style={{ background: 'rgba(99,102,241,0.06)' }}>
                                                        {inSym} → {outSym}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 text-right text-gray-300 font-mono">{parseFloat(ethers.formatEther(ev.amountIn)).toFixed(4)}</td>
                                                <td className="py-3.5 text-right text-emerald-400 font-mono">{parseFloat(ethers.formatEther(ev.amountOut)).toFixed(4)}</td>
                                                <td className="py-3.5 text-right">
                                                    <a href={`${BLOCK_EXPLORER}/tx/${ev.txHash}`} target="_blank" rel="noreferrer"
                                                        className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-mono transition-colors">
                                                        {ev.txHash ? ev.txHash.slice(0, 8) + '…' : '—'}
                                                        <ExternalLinkIcon size={10} />
                                                    </a>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}