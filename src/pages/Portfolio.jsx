import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWallet } from '../context/WalletContext';
import { getPoolContract, getTokenContract, truncateAddress } from '../utils/contracts';
import { ADDRESSES, TOKEN_SYMBOLS, BLOCK_EXPLORER } from '../config';
import { fetchSwapEvents } from '../utils/events';
import { WalletIcon, ExternalLinkIcon } from '../components/Icons';

export default function Portfolio() {
    const { address, provider, connectWallet } = useWallet();

    const [balances, setBalances] = useState({ swpa: '—', swpb: '—', bnb: '—' });
    const [poolData, setPoolData] = useState({ userShares: 0n, total: 0n });
    const [swapHistory, setSwapHistory] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchPortfolio = useCallback(async () => {
        if (!address || !provider) return;
        setLoading(true);
        try {
            const tA = getTokenContract(ADDRESSES.TokenA, provider);
            const tB = getTokenContract(ADDRESSES.TokenB, provider);
            const pool = getPoolContract(provider);

            const [bA, bB, bnb, userShares, total] = await Promise.all([
                tA.balanceOf(address),
                tB.balanceOf(address),
                provider.getBalance(address),
                pool.liquidity(address),
                pool.totalliquidity(),
            ]);

            setBalances({
                swpa: parseFloat(ethers.formatEther(bA)).toFixed(4),
                swpb: parseFloat(ethers.formatEther(bB)).toFixed(4),
                bnb: parseFloat(ethers.formatEther(bnb)).toFixed(6),
            });
            setPoolData({ userShares, total });

            // Fetch user's swap history via BscScan API (avoids RPC eth_getLogs rate limit)
            const allSwaps = await fetchSwapEvents(100);
            const userSwaps = allSwaps
                .filter((ev) => ev.user.toLowerCase() === address.toLowerCase())
                .slice(0, 20);
            setSwapHistory(userSwaps.map((ev) => ({
                tokenIn: ev.tokenIn,
                tokenOut: ev.tokenOut,
                amountIn: ev.amountIn,
                amountOut: ev.amountOut,
                txHash: ev.txHash,
            })));
        } catch (e) { console.error(e); }
        setLoading(false);
    }, [address, provider]);

    useEffect(() => { fetchPortfolio(); }, [fetchPortfolio]);

    const pct = poolData.total > 0n
        ? ((Number(poolData.userShares) / Number(poolData.total)) * 100).toFixed(3)
        : '0.000';

    const tokenCards = [
        { symbol: 'SWPA', amount: balances.swpa, gradient: 'from-indigo-500 to-blue-500', border: 'border-indigo-500/10' },
        { symbol: 'SWPB', amount: balances.swpb, gradient: 'from-violet-500 to-purple-500', border: 'border-violet-500/10' },
        { symbol: 'tBNB', amount: balances.bnb, gradient: 'from-amber-500 to-orange-500', border: 'border-amber-500/10' },
    ];

    return (
        <div className="min-h-screen pt-28 pb-16 px-6">
            <div className="max-w-3xl mx-auto">
                <h1 className="text-3xl font-bold text-white mb-1.5 animate-fade-in-up">Portfolio</h1>
                <p className="text-gray-500 text-sm mb-8 animate-fade-in-up" style={{ animationDelay: '80ms' }}>
                    Your wallet balances and swap history
                </p>

                {!address ? (
                    <div className="glass-card p-8 animate-pulse-glow">
                        <div className="text-center py-8">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 flex items-center justify-center mx-auto mb-5
                              border border-indigo-500/10">
                                <WalletIcon size={28} className="text-indigo-400" />
                            </div>
                            <p className="text-gray-400 mb-5 text-sm">Connect your wallet to view your portfolio</p>
                            <button onClick={connectWallet}
                                className="relative px-7 py-2.5 rounded-xl text-white text-sm font-semibold overflow-hidden
                           hover:scale-[1.03] active:scale-[0.97] transition-all duration-300 group">
                                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-violet-600 animate-gradient" />
                                <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-all duration-300" />
                                <span className="relative">Connect Wallet</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Connected address */}
                        <div className="flex items-center gap-2 mb-8 animate-fade-in-up" style={{ animationDelay: '120ms' }}>
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-sm font-mono text-gray-500">{address}</span>
                        </div>

                        {loading ? (
                            <div className="text-center py-16 text-gray-500">
                                <div className="spinner mx-auto mb-4" />
                                <span className="text-sm">Fetching on-chain data…</span>
                            </div>
                        ) : (
                            <>
                                {/* Token balances */}
                                <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4 animate-fade-in-up" style={{ animationDelay: '160ms' }}>
                                    Token Balances
                                </h2>
                                <div className="grid grid-cols-3 gap-4 mb-10 stagger-children">
                                    {tokenCards.map((tc) => (
                                        <div key={tc.symbol} className={`glass-card p-5 animate-fade-in-up group ${tc.border}`}>
                                            <div className={`text-[10px] font-bold uppercase tracking-widest mb-2
                                       bg-gradient-to-r ${tc.gradient} bg-clip-text text-transparent`}>
                                                {tc.symbol}
                                            </div>
                                            <div className="text-2xl font-bold text-white font-mono">{tc.amount}</div>
                                        </div>
                                    ))}
                                </div>

                                {/* Pool share */}
                                <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4 animate-fade-in-up" style={{ animationDelay: '350ms' }}>
                                    Pool Position
                                </h2>
                                <div className="glass-card p-6 mb-10 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <p className="text-[10px] text-gray-500 mb-1.5 uppercase tracking-widest font-medium">Liquidity Shares</p>
                                            <p className="text-2xl font-bold text-white font-mono">
                                                {parseFloat(ethers.formatEther(poolData.userShares)).toFixed(4)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] text-gray-500 mb-1.5 uppercase tracking-widest font-medium">Pool Ownership</p>
                                            <p className="text-2xl font-bold gradient-text font-mono">{pct}%</p>
                                        </div>
                                    </div>
                                    {/* Animated progress bar */}
                                    <div className="mt-5 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(99,102,241,0.08)' }}>
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 animate-gradient
                                 transition-all duration-1000 ease-out"
                                            style={{ width: `${Math.min(parseFloat(pct), 100)}%` }}
                                        />
                                    </div>
                                </div>

                                {/* Swap history */}
                                <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4 animate-fade-in-up" style={{ animationDelay: '450ms' }}>
                                    Your Swap History
                                </h2>
                                <div className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
                                    {swapHistory.length === 0 ? (
                                        <p className="text-center text-gray-600 py-10 text-sm">No swaps found for this wallet</p>
                                    ) : (
                                        <div className="space-y-1">
                                            {swapHistory.map((ev, i) => {
                                                const inSym = TOKEN_SYMBOLS[ev.tokenIn] || truncateAddress(ev.tokenIn);
                                                const outSym = TOKEN_SYMBOLS[ev.tokenOut] || truncateAddress(ev.tokenOut);
                                                return (
                                                    <div key={i}
                                                        className="flex items-center justify-between py-3 px-2 -mx-2 rounded-xl
                                       border-b border-white/3 last:border-0
                                       hover:bg-indigo-500/3 transition-all duration-200 animate-fade-in"
                                                        style={{ animationDelay: `${i * 50}ms` }}>
                                                        <div className="flex items-center gap-3">
                                                            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-indigo-500/15 text-indigo-300 uppercase tracking-wider"
                                                                style={{ background: 'rgba(99,102,241,0.06)' }}>
                                                                {inSym} → {outSym}
                                                            </span>
                                                            <span className="text-sm text-gray-400 font-mono">
                                                                {parseFloat(ethers.formatEther(ev.amountIn)).toFixed(4)} → {parseFloat(ethers.formatEther(ev.amountOut)).toFixed(4)}
                                                            </span>
                                                        </div>
                                                        <a
                                                            href={`${BLOCK_EXPLORER}/tx/${ev.txHash}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-mono transition-colors"
                                                        >
                                                            View <ExternalLinkIcon size={10} />
                                                        </a>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
