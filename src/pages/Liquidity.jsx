import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWallet } from '../context/WalletContext';
import { getPoolContract, getTokenContract, ensureApproval } from '../utils/contracts';
import { ADDRESSES } from '../config';
import { useToast } from '../components/Toast';
import { DropletIcon } from '../components/Icons';

export default function Liquidity() {
    const { address, provider, signer, connectWallet } = useWallet();
    const { toast, ToastContainer } = useToast();

    const [tab, setTab] = useState('add');
    const [amountA, setAmountA] = useState('');
    const [amountB, setAmountB] = useState('');
    const [shares, setShares] = useState('');
    const [reserves, setReserves] = useState({ rA: 0n, rB: 0n, total: 0n });
    const [userShares, setUserShares] = useState(0n);
    const [loading, setLoading] = useState(false);

    const fetchPoolData = useCallback(async () => {
        const p = provider || (window.ethereum ? new ethers.BrowserProvider(window.ethereum) : null);
        if (!p) return;
        try {
            const pool = getPoolContract(p);
            const [rA, rB, total] = await Promise.all([
                pool.reserveA(), pool.reserveB(), pool.totalliquidity()
            ]);
            setReserves({ rA, rB, total });
            if (address) {
                const us = await pool.liquidity(address);
                setUserShares(us);
            }
        } catch (e) { console.error(e); }
    }, [provider, address]);

    useEffect(() => { fetchPoolData(); }, [fetchPoolData]);

    const handleAdd = async () => {
        if (!signer || !amountA || !amountB) return;
        setLoading(true);
        try {
            const wA = ethers.parseEther(amountA);
            const wB = ethers.parseEther(amountB);
            toast.info('Checking approvals...');
            await ensureApproval(getTokenContract(ADDRESSES.TokenA, signer), address, ADDRESSES.LiquidityPool, wA);
            await ensureApproval(getTokenContract(ADDRESSES.TokenB, signer), address, ADDRESSES.LiquidityPool, wB);
            const pool = getPoolContract(signer);
            toast.info('Adding liquidity...');
            const tx = await pool.addLiquidity(wA, wB);
            await tx.wait();
            toast.success('Liquidity added successfully!');
            setAmountA(''); setAmountB('');
            fetchPoolData();
        } catch (err) {
            if (err.code === 'ACTION_REJECTED') toast.error('Transaction cancelled');
            else toast.error(err.reason || err.message || 'Failed to add liquidity');
        } finally { setLoading(false); }
    };

    const handleRemove = async () => {
        if (!signer || !shares) return;
        setLoading(true);
        try {
            const pool = getPoolContract(signer);
            toast.info('Removing liquidity...');
            const tx = await pool.removeLiquidity(ethers.parseEther(shares));
            await tx.wait();
            toast.success('Liquidity removed!');
            setShares('');
            fetchPoolData();
        } catch (err) {
            if (err.code === 'ACTION_REJECTED') toast.error('Transaction cancelled');
            else toast.error(err.reason || err.message || 'Failed to remove liquidity');
        } finally { setLoading(false); }
    };

    const userPct = reserves.total > 0n
        ? ((Number(userShares) / Number(reserves.total)) * 100).toFixed(2)
        : '0.00';

    return (
        <div className="min-h-screen pt-28 pb-16 px-6">
            <ToastContainer />
            <div className="max-w-lg mx-auto">
                <h1 className="text-3xl font-bold text-white mb-1.5 animate-fade-in-up">Liquidity</h1>
                <p className="text-gray-500 text-sm mb-8 animate-fade-in-up" style={{ animationDelay: '80ms' }}>
                    Provide tokens to the pool and earn 0.3% on swaps
                </p>

                {/* Pool Info Card */}
                <div className="glass-card p-6 mb-6 animate-fade-in-up" style={{ animationDelay: '120ms' }}>
                    <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-5">Pool Reserves</h2>
                    <div className="space-y-3.5">
                        {[
                            { label: 'Reserve SWPA', value: `${parseFloat(ethers.formatEther(reserves.rA)).toFixed(4)} SWPA` },
                            { label: 'Reserve SWPB', value: `${parseFloat(ethers.formatEther(reserves.rB)).toFixed(4)} SWPB` },
                            { label: 'Total Liquidity', value: parseFloat(ethers.formatEther(reserves.total)).toFixed(4) },
                            ...(address ? [{ label: 'Your Shares', value: `${parseFloat(ethers.formatEther(userShares)).toFixed(4)} (${userPct}%)` }] : [])
                        ].map((row) => (
                            <div key={row.label} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                                <span className="text-sm text-gray-500">{row.label}</span>
                                <span className="text-sm text-white font-medium font-mono">{row.value}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Main Card */}
                <div className="animate-fade-in-up" style={{ animationDelay: '200ms' }}>
                    {!address ? (
                        <div className="glass-card p-8 animate-pulse-glow">
                            <div className="text-center py-6">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 flex items-center justify-center mx-auto mb-5
                                border border-indigo-500/10">
                                    <DropletIcon size={28} className="text-indigo-400" />
                                </div>
                                <p className="text-gray-400 mb-5 text-sm">Connect your wallet to manage liquidity</p>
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
                        <div className="glass-card p-6">
                            {/* Tabs */}
                            <div className="flex gap-1 mb-6 p-1 rounded-xl" style={{ background: 'rgba(99,102,241,0.04)' }}>
                                {['add', 'remove'].map((t) => (
                                    <button
                                        key={t}
                                        onClick={() => setTab(t)}
                                        className={`flex-1 py-2.5 rounded-xl text-sm font-medium capitalize transition-all duration-300
                      ${tab === t
                                                ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/20 shadow-sm shadow-indigo-500/10'
                                                : 'text-gray-500 hover:text-gray-300'}`}
                                    >
                                        {t} Liquidity
                                    </button>
                                ))}
                            </div>

                            {tab === 'add' ? (
                                <div className="space-y-3">
                                    <div className="rounded-xl p-4 border border-white/5 transition-all duration-300 hover:border-indigo-500/15"
                                        style={{ background: 'rgba(99,102,241,0.04)' }}>
                                        <label className="text-xs text-gray-500 mb-2 block uppercase tracking-wider font-medium">SWPA Amount</label>
                                        <input
                                            type="number" min="0" placeholder="0.0" value={amountA}
                                            onChange={(e) => setAmountA(e.target.value)}
                                            className="bg-transparent text-2xl font-bold text-white placeholder-gray-700 outline-none w-full"
                                        />
                                    </div>
                                    <div className="flex justify-center">
                                        <span className="text-gray-600 text-lg font-light">+</span>
                                    </div>
                                    <div className="rounded-xl p-4 border border-white/5 transition-all duration-300 hover:border-violet-500/15"
                                        style={{ background: 'rgba(139,92,246,0.04)' }}>
                                        <label className="text-xs text-gray-500 mb-2 block uppercase tracking-wider font-medium">SWPB Amount</label>
                                        <input
                                            type="number" min="0" placeholder="0.0" value={amountB}
                                            onChange={(e) => setAmountB(e.target.value)}
                                            className="bg-transparent text-2xl font-bold text-white placeholder-gray-700 outline-none w-full"
                                        />
                                    </div>
                                    <button
                                        onClick={handleAdd}
                                        disabled={loading || !amountA || !amountB}
                                        className="w-full py-3.5 mt-2 rounded-xl font-bold text-sm text-white overflow-hidden relative
                               hover:scale-[1.01] active:scale-[0.99] transition-all duration-300
                               disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-teal-600 animate-gradient" />
                                        <span className="relative flex items-center justify-center gap-2">
                                            {loading && <div className="spinner !w-4 !h-4 !border-white/30 !border-t-white" />}
                                            {loading ? 'Adding...' : 'Add Liquidity'}
                                        </span>
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="rounded-xl p-4 border border-white/5 transition-all duration-300 hover:border-indigo-500/15"
                                        style={{ background: 'rgba(99,102,241,0.04)' }}>
                                        <div className="flex justify-between mb-2">
                                            <label className="text-xs text-gray-500 uppercase tracking-wider font-medium">Shares to Remove</label>
                                            <button
                                                onClick={() => setShares(ethers.formatEther(userShares))}
                                                className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 uppercase tracking-wider transition-colors"
                                            >MAX</button>
                                        </div>
                                        <input
                                            type="number" min="0" placeholder="0.0" value={shares}
                                            onChange={(e) => setShares(e.target.value)}
                                            className="bg-transparent text-2xl font-bold text-white placeholder-gray-700 outline-none w-full"
                                        />
                                        <p className="text-xs text-gray-600 mt-2 font-mono">
                                            Available: {parseFloat(ethers.formatEther(userShares)).toFixed(4)} shares
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleRemove}
                                        disabled={loading || !shares}
                                        className="w-full py-3.5 rounded-xl font-bold text-sm text-white overflow-hidden relative
                               hover:scale-[1.01] active:scale-[0.99] transition-all duration-300
                               disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-r from-rose-500 to-pink-600 animate-gradient" />
                                        <span className="relative flex items-center justify-center gap-2">
                                            {loading && <div className="spinner !w-4 !h-4 !border-white/30 !border-t-white" />}
                                            {loading ? 'Removing...' : 'Remove Liquidity'}
                                        </span>
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
