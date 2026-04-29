import { useNavigate } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { ShieldIcon, EyeIcon, ZapIcon } from '../components/Icons';

const features = [
    {
        icon: ShieldIcon,
        title: 'Decentralized',
        desc: 'Swap tokens directly from your wallet. Your keys, your coins — always.',
        gradient: 'from-indigo-500 to-blue-500',
    },
    {
        icon: EyeIcon,
        title: 'Transparent',
        desc: 'All trades happen on-chain. Verify every transaction on BscScan.',
        gradient: 'from-violet-500 to-purple-500',
    },
    {
        icon: ZapIcon,
        title: 'Low Fees',
        desc: 'Only 0.3% swap fee plus gas. No accounts, no hidden charges.',
        gradient: 'from-amber-500 to-orange-500',
    },
];

export default function Landing() {
    const navigate = useNavigate();
    const { address, connectWallet } = useWallet();

    return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6 pt-20 relative overflow-hidden">
            {/* Animated background orbs */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-indigo-600/8 blur-[120px] animate-orb-1" />
                <div className="absolute bottom-[-15%] right-[-5%] w-[500px] h-[500px] rounded-full bg-violet-600/8 blur-[100px] animate-orb-2" />
                <div className="absolute top-[40%] left-[60%] w-[300px] h-[300px] rounded-full bg-purple-600/5 blur-[80px] animate-orb-1" />
            </div>

            {/* Hero */}
            <div className="text-center max-w-3xl mx-auto mb-24 relative z-10">
                {/* Badge */}
                <div className="animate-fade-in-up inline-flex items-center gap-2.5 px-5 py-2 rounded-full border border-indigo-500/20 text-indigo-300 text-xs font-medium mb-10"
                    style={{ background: 'rgba(99,102,241,0.06)' }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                    Live on BNB Smart Chain Testnet
                </div>

                {/* Title */}
                <h1 className="animate-fade-in-up text-7xl md:text-9xl font-black text-white mb-8 leading-none tracking-tighter"
                    style={{ animationDelay: '100ms' }}>
                    Swap<span className="gradient-text">X</span>
                </h1>

                {/* Subtitle */}
                <p className="animate-fade-in-up text-xl md:text-2xl text-gray-400 mb-12 leading-relaxed max-w-xl mx-auto"
                    style={{ animationDelay: '200ms' }}>
                    Swap tokens directly from your wallet.{' '}
                    <span className="text-white font-medium">No signup. No middlemen.</span>
                </p>

                {/* CTA buttons */}
                <div className="animate-fade-in-up flex items-center justify-center gap-4"
                    style={{ animationDelay: '300ms' }}>
                    <button
                        onClick={() => navigate('/swap')}
                        className="relative px-9 py-4 rounded-2xl text-white font-semibold text-lg overflow-hidden
                       hover:scale-[1.03] active:scale-[0.97] transition-all duration-300 
                       shadow-2xl shadow-indigo-500/20 hover:shadow-indigo-500/30 group"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-600 animate-gradient" />
                        <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-all duration-300" />
                        <span className="relative flex items-center gap-2">
                            Launch App
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                                className="group-hover:translate-x-1 transition-transform duration-200">
                                <path d="M5 12h14M12 5l7 7-7 7" />
                            </svg>
                        </span>
                    </button>
                    {!address && (
                        <button
                            onClick={connectWallet}
                            className="px-9 py-4 rounded-2xl border border-white/8 text-gray-300 font-semibold text-lg
                         hover:bg-white/4 hover:border-white/15 hover:text-white transition-all duration-300"
                        >
                            Connect Wallet
                        </button>
                    )}
                </div>
            </div>

            {/* Feature cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl w-full mx-auto mb-24 relative z-10 stagger-children">
                {features.map((f, i) => {
                    const Icon = f.icon;
                    return (
                        <div
                            key={i}
                            className="glass-card p-7 animate-fade-in-up group cursor-default"
                            style={{ animationDelay: `${400 + i * 100}ms` }}
                        >
                            {/* Icon */}
                            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.gradient} flex items-center justify-center mb-5
                              opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all duration-300
                              shadow-lg group-hover:shadow-xl`}
                                style={{ boxShadow: '0 4px 20px rgba(99,102,241,0.15)' }}>
                                <Icon size={22} className="text-white" />
                            </div>
                            <h3 className="text-white font-bold text-lg mb-2.5">{f.title}</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
                        </div>
                    );
                })}
            </div>

            {/* Stats row */}
            <div className="animate-fade-in-up flex flex-wrap justify-center gap-12 text-center mb-24 relative z-10"
                style={{ animationDelay: '700ms' }}>
                {[
                    { label: 'Smart Contract', value: 'BNB Testnet' },
                    { label: 'Swap Fee', value: '0.3%' },
                    { label: 'Token Pairs', value: 'SWPA / SWPB' },
                    { label: 'Custody', value: 'Non-custodial' },
                ].map((s) => (
                    <div key={s.label} className="group">
                        <div className="text-2xl font-bold text-white group-hover:gradient-text transition-all duration-300">{s.value}</div>
                        <div className="text-xs text-gray-500 mt-1.5 uppercase tracking-wider font-medium">{s.label}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}
