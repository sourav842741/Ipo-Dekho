import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import IPOCard from './IPOCard';
import useWatchlist from '../hooks/useWatchlist';

const API_URL = import.meta.env.VITE_API_URL || '/api';

function parseGMP(gmpStr) {
  const num = gmpStr.replace(/[₹,\s]/g, '');
  return parseFloat(num) || 0;
}

function getLatestGmp(gmpHistory) {
  if (!gmpHistory || gmpHistory.length === 0) return 0;
  const sorted = [...gmpHistory].sort((a, b) => {
    const months = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
    const p = s => { const m=s.match(/(\d+)\s+(\w+)/); if(!m)return 0; return months[m[2].toLowerCase().substring(0,3)]*100+parseInt(m[1]); };
    return p(a.date) - p(b.date);
  });
  return parseGMP(sorted[sorted.length - 1].gmp);
}

export default function IPOList() {
  const [ipos, setIpos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [showWatchlistOnly, setShowWatchlistOnly] = useState(false);
  const { watchlist, toggle, isWatchlisted } = useWatchlist();

  useEffect(() => {
    fetchIPOs();
    const interval = setInterval(fetchIPOs, 120000);
    return () => clearInterval(interval);
  }, []);

  async function fetchIPOs() {
    try {
      setError(null);
      const res = await axios.get(`${API_URL}/ipos`);
      if (res.data.success) {
        setIpos(res.data.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch IPOs');
    } finally {
      setLoading(false);
    }
  }

  let filtered = ipos.filter(ipo => {
    const matchCategory = category === 'all' || ipo.category === category;
    const matchSearch = ipo.name.toLowerCase().includes(search.toLowerCase());
    const matchWatchlist = !showWatchlistOnly || watchlist.includes(ipo.slug);
    return matchCategory && matchSearch && matchWatchlist;
  });

  if (sortBy === 'gmp-desc') {
    filtered = [...filtered].sort((a, b) => getLatestGmp(b.gmpHistory) - getLatestGmp(a.gmpHistory));
  } else if (sortBy === 'gmp-asc') {
    filtered = [...filtered].sort((a, b) => getLatestGmp(a.gmpHistory) - getLatestGmp(b.gmpHistory));
  }

  const mainboardCount = ipos.filter(i => i.category === 'mainboard').length;
  const smeCount = ipos.filter(i => i.category === 'sme').length;
  const activeGmpCount = ipos.filter(i => i.gmpHistory?.length > 0).length;
  const avgGain = ipos.reduce((sum, ipo) => {
    if (!ipo.gmpHistory?.length) return sum;
    const last = ipo.gmpHistory[ipo.gmpHistory.length - 1];
    const g = parseFloat(last.gain) || 0;
    return sum + g;
  }, 0);
  const avgGainPct = activeGmpCount > 0 ? (avgGain / activeGmpCount).toFixed(1) : '—';

  const tabs = [
    { key: 'all', label: 'All IPOs', count: ipos.length },
    { key: 'mainboard', label: 'Mainboard', count: mainboardCount },
    { key: 'sme', label: 'SME', count: smeCount }
  ];

  if (loading) {
    return (
      <div>
        <div className="skeleton h-64 rounded-2xl mb-8" />
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="glass-card p-6" style={{ animationDelay: `${i * 0.08}s` }}>
              <div className="skeleton h-5 w-3/4 rounded mb-3" />
              <div className="skeleton h-3 w-1/4 rounded mb-4" />
              <div className="skeleton h-8 w-1/3 rounded mb-2" />
              <div className="skeleton h-3 w-1/2 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-white mb-1">Failed to load IPOs</h3>
        <p className="text-sm text-gray-500 mb-6">{error}</p>
        <button onClick={fetchIPOs} className="btn-gold px-6 py-3 text-sm">Retry</button>
      </div>
    );
  }

  return (
    <div className="animate-slide-up">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden mb-10">
        <div className="hero-glow bg-amber-500 w-[500px] h-[500px] -top-40 -left-40 animate-pulse-glow" />
        <div className="hero-glow bg-purple-600 w-[400px] h-[400px] -bottom-32 -right-32 animate-pulse-glow" style={{ animationDelay: '1.5s' }} />

        <div className="relative z-10 text-center max-w-3xl mx-auto py-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-sm text-amber-400 mb-6">
            <span className="relative flex w-2 h-2">
              <span className="absolute inset-0 rounded-full bg-amber-400 opacity-75 animate-ping" />
              <span className="relative rounded-full bg-amber-400 w-2 h-2" />
            </span>
            Live — Auto-Updated Every 30 minutes
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold heading leading-[1.1] tracking-tight">
            Track IPO GMP,
            <br />
            <span className="gradient-gold text-glow-gold">Fully Live.</span>
          </h1>

          <p className="mt-4 text-lg text-gray-400 max-w-xl mx-auto">
            Real-time Grey Market Premium for all Mainboard and SME IPOs — automatically scraped from ipowatch.in.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8">
            <Link to="#list" className="btn-gold px-8 py-3.5 text-base sm:text-lg">
              <span className="flex items-center gap-2">
                View Live IPOs
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
              </span>
            </Link>
            <a href="https://www.bseindia.com/" target="_blank" rel="noopener noreferrer" className="btn-glass px-8 py-3.5 text-base">
              How It Works
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 mt-8 text-sm text-gray-500">
            <span className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              {ipos.length}+ IPOs Tracked
            </span>
            <span className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              Auto-Scraped Data
            </span>
            <span className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              Mainboard + SME
            </span>
            <span className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              30-minutes Refresh
            </span>
          </div>
        </div>
      </section>

      {/* STATS BANNER */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        <div className="glass-card p-5 text-center">
          <div className="text-2xl font-bold heading">
            <span className="gradient-gold">{ipos.length}</span>
          </div>
          <div className="text-xs text-gray-500 mt-1">Total IPOs Tracked</div>
        </div>
        <div className="glass-card p-5 text-center">
          <div className="text-2xl font-bold heading text-amber-400">{activeGmpCount}</div>
          <div className="text-xs text-gray-500 mt-1">Active GMP</div>
        </div>
        <div className="glass-card p-5 text-center">
          <div className="text-2xl font-bold heading">
            <span className="gradient-purple">{mainboardCount}</span>
          </div>
          <div className="text-xs text-gray-500 mt-1">Mainboard IPOs</div>
        </div>
        <div className="glass-card p-5 text-center">
          <div className="text-2xl font-bold heading">
            <span className="gradient-green">{avgGainPct}%</span>
          </div>
          <div className="text-xs text-gray-500 mt-1">Avg GMP Gain</div>
        </div>
      </div>

      {/* FILTERS */}
      <div id="list" className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5 bg-white/5 rounded-xl p-1.5 border border-white/5">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setCategory(tab.key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  category === tab.key ? 'tab-active shadow-sm' : 'tab-inactive'
                }`}
              >
                {tab.label}
                <span className={`ml-1.5 text-xs ${category === tab.key ? 'text-amber-400/70' : 'text-gray-600'}`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Watchlist filter */}
          <button
            onClick={() => setShowWatchlistOnly(p => !p)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
              showWatchlistOnly ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25' : 'bg-white/5 text-gray-500 border border-white/5 hover:text-gray-300'
            }`}
          >
            <svg className={`w-4 h-4 ${showWatchlistOnly ? 'fill-amber-400 text-amber-400' : ''}`} fill={showWatchlistOnly ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
            Watchlist
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/5">{watchlist.length}</span>
          </button>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm font-medium bg-white/5 border border-white/5 text-gray-400 focus:outline-none focus:border-amber-500/30"
          >
            <option value="newest">Newest</option>
            <option value="gmp-desc">GMP ↓</option>
            <option value="gmp-asc">GMP ↑</option>
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search IPOs..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/20 transition-all"
          />
        </div>
      </div>

      {/* IPO GRID */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-400 mb-1">No IPOs found</h3>
          <p className="text-sm text-gray-600">Try adjusting your search or category filter</p>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ipo, i) => (
            <div key={ipo.slug} className="animate-slide-up" style={{ animationDelay: `${i * 0.06}s` }}>
              <IPOCard ipo={ipo} isWatchlisted={isWatchlisted(ipo.slug)} onToggleWatchlist={toggle} />
            </div>
          ))}
        </div>
      )}

      <div className="mt-12 text-center text-xs text-gray-700">
        Data sourced from <a href="https://www.bseindia.com/" target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-amber-400 underline underline-offset-2">bseindia.com</a> &middot; Auto-refreshes every 30 minutes &middot; GMP is unofficial & unregulated
      </div>
    </div>
  );
}
