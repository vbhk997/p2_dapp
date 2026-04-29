import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWallet } from '../context/WalletContext';
import { getPoolContract, getTokenContract, getAmountOut, ensureApproval } from '../utils/contracts';
import { ADDRESSES } from '../config';
import { useToast } from '../components/Toast';
import { PlugIcon, ArrowSwapIcon } from '../components/Icons';

const TOKENS = [
    { symbol: 'SWPA', address: ADDRESSES.TokenA },
    { symbol: 'SWPB', address: ADDRESSES.TokenB },
];

export default function Swap() {
    const { address, provider, signer, connectWallet } = useWallet();
    const { toast, ToastContainer } = useToast();

    const [fromIdx, setFromIdx] = useState(0);
    const [toIdx, setToIdx] = useState(1);
    const [amountIn, setAmountIn] = useState('');
    const [amountOut, setAmountOut] = useState('');
    const [reserveIn, setReserveIn] = useState(0n);
    const [reserveOut, setReserveOut] = useState(0n);
    const [balances, setBalances] = useState({ 0: '—', 1: '—' });
    const [loading, setLoading] = useState(false);
    const [needsApproval, setNeedsApproval] = useState(false);
    const [isFlipping, setIsFlipping] = useState(false);

    const fromToken = TOKENS[fromIdx];
    const toToken = TOKENS[toIdx];

    const fetchReserves = useCallback(async () => {
        const p = provider || (window.ethereum ? new ethers.BrowserProvider(window.ethereum) : null);
        if (!p) return;
        try {
            const pool = getPoolContract(p);
            const rA = await pool.reserveA();
            const rB = await pool.reserveB();
            if (fromIdx === 0) { setReserveIn(rA); setReserveOut(rB); }
            else { setReserveIn(rB); setReserveOut(rA); }
        } catch (e) { console.error(e); }
    }, [provider, fromIdx]);

    const fetchBalances = useCallback(async () => {
        if (!address || !provider) return;
        try {
            const tA = getTokenContract(ADDRESSES.TokenA, provider);
            const tB = getTokenContract(ADDRESSES.TokenB, provider);
            const [bA, bB] = await Promise.all([tA.balanceOf(address), tB.balanceOf(address)]);
            setBalances({
                0: parseFloat(ethers.formatEther(bA)).toFixed(4),
                1: parseFloat(ethers.formatEther(bB)).toFixed(4),
            });
        } catch (e) { console.error(e); }
    }, [address, provider]);

    useEffect(() => { fetchReserves(); }, [fetchReserves]);
    useEffect(() => { fetchBalances(); }, [fetchBalances]);

    useEffect(() => {
        if (!amountIn || isNaN(amountIn) || Number(amountIn) <= 0) {
            setAmountOut('');
            setNeedsApproval(false);
            return;
        }
        try {
            const amtWei = ethers.parseEther(amountIn);
            const out = getAmountOut(amtWei, reserveIn, reserveOut);
            setAmountOut(parseFloat(ethers.formatEther(out)).toFixed(6));
        } catch { setAmountOut(''); }
    }, [amountIn, reserveIn, reserveOut]);

    useEffect(() => {
        async function checkApproval() {
            if (!address || !provider || !amountIn || Number(amountIn) <= 0) { setNeedsApproval(false); return; }
            try {
                const amtWei = ethers.parseEther(amountIn);
                const tokenContract = getTokenContract(fromToken.address, provider);
                const allowance = await tokenContract.allowance(address, ADDRESSES.LiquidityPool);
                setNeedsApproval(allowance < amtWei);
            } catch { setNeedsApproval(false); }
        }
        checkApproval();
    }, [address, provider, amountIn, fromToken]);

    const flipTokens = () => {
        setIsFlipping(true);
        setTimeout(() => {
            setFromIdx(toIdx);
            setToIdx(fromIdx);
            setAmountIn('');
            setAmountOut('');
            setIsFlipping(false);
        }, 200);
    };

    const handleApprove = async () => {
        if (!signer) return;
        setLoading(true);
        try {
            const tokenContract = getTokenContract(fromToken.address, signer);
            toast.info('Approving token spend...');
            const tx = await tokenContract.approve(ADDRESSES.LiquidityPool, ethers.MaxUint256);
            await tx.wait();
            toast.success('Token approved!');
            setNeedsApproval(false);
        } catch (err) {
            toast.error(err.reason || err.message || 'Approval failed');
        } finally { setLoading(false); }
    };

    const handleSwap = async () => {
        if (!signer || !amountIn) return;
        setLoading(true);
        try {
            const amtWei = ethers.parseEther(amountIn);
            await ensureApproval(getTokenContract(fromToken.address, signer), address, ADDRESSES.LiquidityPool, amtWei);
            const pool = getPoolContract(signer);
            toast.info('Submitting swap...');
            const tx = await pool.swap(fromToken.address, amtWei);
            await tx.wait();
            toast.success(`Swapped ${amountIn} ${fromToken.symbol} → ~${amountOut} ${toToken.symbol}`);
            setAmountIn('');
            setAmountOut('');
            fetchReserves();
            fetchBalances();
        } catch (err) {
            if (err.code === 'ACTION_REJECTED') toast.error('Transaction cancelled');
            else toast.error(err.reason || err.message || 'Swap failed');
        } finally { setLoading(false); }
    };

    const rate = reserveIn && reserveOut && reserveIn > 0n
        ? (parseFloat(ethers.formatEther(reserveOut)) / parseFloat(ethers.formatEther(reserveIn))).toFixed(4)
        : '—';

    return (
        <div className="min-h-screen flex items-center justify-center px-6 pt-20 relative">
            <ToastContainer />
            <div className="w-full max-w-md animate-slide-in-bottom">
                <h1 className="text-3xl font-bold text-white mb-1.5">Swap</h1>
                <p className="text-gray-500 text-sm mb-6">Exchange tokens instantly at market rate</p>

                {!address ? (
                    <div className="glass-card p-8 animate-pulse-glow">
                        <div className="text-center py-6">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 flex items-center justify-center mx-auto mb-5
                              border border-indigo-500/10">
                                <PlugIcon size={28} className="text-indigo-400" />
                            </div>
                            <p className="text-gray-400 mb-5 text-sm">Connect your wallet to start swapping</p>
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
                    <div className="glass-card p-6 animate-pulse-glow">
                        {/* Shimmer edge */}
                        <div className="absolute top-0 left-0 right-0 h-px animate-shimmer" />

                        {/* From */}
                        <div className="rounded-2xl p-4 mb-2 border border-white/5 transition-all duration-300 hover:border-indigo-500/15"
                            style={{ background: 'rgba(99,102,241,0.04)' }}>
                            <div className="flex justify-between mb-2.5">
                                <span className="text-xs text-gray-500 font-medium uppercase tracking-wider">From</span>
                                <span className="text-xs text-gray-500">Balance: <span className="text-gray-400">{balances[fromIdx]}</span> {fromToken.symbol}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <input
                                    type="number" min="0" placeholder="0.0" value={amountIn}
                                    onChange={(e) => setAmountIn(e.target.value)}
                                    className="bg-transparent text-3xl font-bold text-white placeholder-gray-700 outline-none flex-1 w-0"
                                />
                                <div className="flex items-center gap-2 px-4 py-2 rounded-xl border border-indigo-500/20"
                                    style={{ background: 'rgba(99,102,241,0.08)' }}>
                                    <span className="text-indigo-300 font-bold text-sm">{fromToken.symbol}</span>
                                </div>
                            </div>
                            <button
                                onClick={() => setAmountIn(balances[fromIdx])}
                                className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 mt-2 uppercase tracking-wider transition-colors"
                            >MAX</button>
                        </div>

                        {/* Flip */}
                        <div className="flex justify-center my-1 relative z-10">
                            <button
                                onClick={flipTokens}
                                className={`w-10 h-10 rounded-xl border border-indigo-500/15 flex items-center justify-center
                           text-gray-400 hover:text-indigo-300 hover:border-indigo-500/30 transition-all duration-300
                           hover:shadow-lg hover:shadow-indigo-500/10
                           ${isFlipping ? 'rotate-180' : ''}`}
                                style={{ background: 'rgba(99,102,241,0.06)', transition: 'transform 0.3s ease, all 0.3s ease' }}
                            >
                                <ArrowSwapIcon size={18} />
                            </button>
                        </div>

                        {/* To */}
                        <div className="rounded-2xl p-4 mb-4 border border-white/5 transition-all duration-300"
                            style={{ background: 'rgba(139,92,246,0.04)' }}>
                            <div className="flex justify-between mb-2.5">
                                <span className="text-xs text-gray-500 font-medium uppercase tracking-wider">To (estimated)</span>
                                <span className="text-xs text-gray-500">Balance: <span className="text-gray-400">{balances[toIdx]}</span> {toToken.symbol}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <input readOnly placeholder="0.0" value={amountOut}
                                    className="bg-transparent text-3xl font-bold text-white placeholder-gray-700 outline-none flex-1 w-0" />
                                <div className="flex items-center gap-2 px-4 py-2 rounded-xl border border-violet-500/20"
                                    style={{ background: 'rgba(139,92,246,0.08)' }}>
                                    <span className="text-violet-300 font-bold text-sm">{toToken.symbol}</span>
                                </div>
                            </div>
                        </div>

                        {/* Rate info */}
                        {amountIn && amountOut && (
                            <div className="text-xs text-gray-500 flex justify-between mb-5 px-1 animate-fade-in">
                                <span className="uppercase tracking-wider font-medium">Rate</span>
                                <span className="text-gray-400 font-mono">1 {fromToken.symbol} ≈ {rate} {toToken.symbol}</span>
                            </div>
                        )}

                        {/* Action buttons */}
                        {needsApproval ? (
                            <button
                                onClick={handleApprove}
                                disabled={loading}
                                className="w-full py-3.5 rounded-xl font-bold text-sm text-white overflow-hidden relative
                           hover:scale-[1.01] active:scale-[0.99] transition-all duration-300
                           disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-amber-500 to-orange-500 animate-gradient" />
                                <span className="relative flex items-center justify-center gap-2">
                                    {loading && <div className="spinner !w-4 !h-4 !border-white/30 !border-t-white" />}
                                    {loading ? 'Approving...' : `Approve ${fromToken.symbol}`}
                                </span>
                            </button>
                        ) : (
                            <button
                                onClick={handleSwap}
                                disabled={loading || !amountIn || !amountOut}
                                className="w-full py-3.5 rounded-xl font-bold text-sm text-white overflow-hidden relative
                           hover:scale-[1.01] active:scale-[0.99] transition-all duration-300
                           disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-600 animate-gradient" />
                                <span className="relative flex items-center justify-center gap-2">
                                    {loading && <div className="spinner !w-4 !h-4 !border-white/30 !border-t-white" />}
                                    {loading ? 'Swapping...' : 'Swap'}
                                </span>
                            </button>
                        )}

                        <p className="text-center text-[11px] text-gray-600 mt-3.5 font-medium tracking-wider uppercase">0.3% swap fee</p>
                    </div>
                )}
            </div>
        </div>
    );
}
