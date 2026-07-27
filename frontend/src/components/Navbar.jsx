import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 nav-blur border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <svg className="w-5 h-5 text-slate-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 17l5-6 4 3 7-8" />
                <circle cx="20" cy="6" r="1.5" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <span className="text-xl font-bold heading text-white">
              IPO<span className="gradient-gold"> Dekho</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-sm text-gray-400 hover:text-amber-400 transition-colors">All IPOs</Link>
            <Link to="/?category=mainboard" className="text-sm text-gray-400 hover:text-amber-400 transition-colors">Mainboard</Link>
            <Link to="/?category=sme" className="text-sm text-gray-400 hover:text-amber-400 transition-colors">SME</Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs text-amber-400">
              <span className="relative flex w-2 h-2">
                <span className="absolute inset-0 rounded-full bg-amber-400 opacity-75 animate-ping" />
                <span className="relative rounded-full bg-amber-400 w-2 h-2" />
              </span>
              <span className="mono">LIVE</span>
            </div>
            <a href="https://souravkumar.online/" target="_blank" rel="noopener noreferrer" className="btn-glass px-4 py-2 text-xs hidden sm:block">
              Sourav Kumar
            </a>
          </div>
        </div>
      </div>
    </nav>
  );
}
