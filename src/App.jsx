import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { WalletProvider } from './context/WalletContext';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Swap from './pages/Swap';
import Liquidity from './pages/Liquidity';
import Explorer from './pages/Explorer';
import Portfolio from './pages/Portfolio';

export default function App() {
  return (
    <WalletProvider>
      <BrowserRouter>
        <div className="min-h-screen relative" style={{ background: '#050816' }}>
          {/* Background gradient mesh */}
          <div className="fixed inset-0 pointer-events-none overflow-hidden">
            <div className="absolute top-0 left-1/4 w-[700px] h-[700px] bg-indigo-600/5 rounded-full blur-[150px] animate-orb-1" />
            <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-violet-600/5 rounded-full blur-[130px] animate-orb-2" />
            {/* Subtle grid */}
            <div className="absolute inset-0 opacity-[0.02]"
              style={{ backgroundImage: 'linear-gradient(rgba(99,102,241,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.3) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
          </div>
          <Navbar />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/swap" element={<Swap />} />
            <Route path="/liquidity" element={<Liquidity />} />
            <Route path="/explorer" element={<Explorer />} />
            <Route path="/portfolio" element={<Portfolio />} />
          </Routes>
        </div>
      </BrowserRouter>
    </WalletProvider>
  );
}
