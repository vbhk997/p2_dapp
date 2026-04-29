import { NavLink, useNavigate } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { truncateAddress } from '../utils/contracts';

const navLinks = [
    { to: '/swap', label: 'Swap' },
    { to: '/liquidity', label: 'Liquidity' },
    { to: '/explorer', label: 'Explorer' },
    { to: '/portfolio', label: 'Portfolio' },
];

export default function Navbar() {
    const { address, connectWallet, disconnectWallet } = useWallet();
    const navigate = useNavigate();

    return (
        <nav className="fixed top-0 left-0 right-0 z-40 border-b border-indigo-500/5"
            style={{ background: 'rgba(5,8,22,0.8)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}>
            <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                {/* Logo */}
                <button
                    onClick={() => navigate('/')}
                    className="flex items-center gap-2.5 group"
                >
                    <div className="relative w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden">
                        {/* Animated gradient background */}
                        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 animate-gradient opacity-90" />
                        {/* Inner glow */}
                        <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        <span className="relative font-black text-white text-xs tracking-tight">SX</span>
                    </div>
                    <span className="font-bold text-xl text-white tracking-tight">
                        Swap<span className="gradient-text">X</span>
                    </span>
                </button>

                {/* Nav links */}
                <div className="hidden md:flex items-center gap-0.5 p-1 rounded-2xl"
                    style={{ background: 'rgba(99, 102, 241, 0.04)' }}>
                    {navLinks.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            className={({ isActive }) =>
                                `px-4 py-1.5 rounded-xl text-sm font-medium transition-all duration-300
                ${isActive
                                    ? 'bg-indigo-500/15 text-indigo-300 shadow-sm shadow-indigo-500/10'
                                    : 'text-gray-500 hover:text-gray-300 hover:bg-white/3'
                                }`
                            }
                        >
                            {link.label}
                        </NavLink>
                    ))}
                </div>

                {/* Wallet button */}
                {address ? (
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-emerald-500/15"
                            style={{ background: 'rgba(16, 185, 129, 0.06)' }}>
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-emerald-400 text-sm font-mono">{truncateAddress(address)}</span>
                        </div>
                        <button
                            onClick={disconnectWallet}
                            className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-300 hover:bg-white/4 rounded-xl transition-all duration-300"
                        >
                            Disconnect
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={connectWallet}
                        className="relative px-5 py-2 rounded-xl text-white text-sm font-semibold overflow-hidden
                       hover:scale-[1.03] active:scale-[0.97] transition-all duration-300 group"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-violet-600 animate-gradient" />
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-white/10 transition-opacity duration-300" />
                        <span className="relative">Connect Wallet</span>
                    </button>
                )}
            </div>
        </nav>
    );
}
