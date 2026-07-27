import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatTime12Hour, isUpTrend, isDownTrend } from '../utils/formatTime12Hour';
import { parsePriceRange } from '../utils/parsePriceRange';
import SubscriptionCard from './SubscriptionCard';

const API_URL = import.meta.env.VITE_API_URL || '/api';

function parseGMP(gmpStr) {
  const num = gmpStr.replace(/[₹,\s]/g, '');
  return parseFloat(num) || 0;
}

function registrarAllotmentUrl(registrar) {
  if (!registrar) return 'https://www.bseindia.com/investors/appli_check.aspx';
  const r = registrar.toLowerCase();
  if (r.includes('kfintech') || r.includes('kfin') || r.includes('karvy'))
    return 'https://ris.kfintech.com/ipostatus/';
  if (r.includes('link') || r.includes('intime') || r.includes('mufg'))
    return 'https://linkintime.co.in/initial_offer/public-issues.html';
  if (r.includes('bigshare'))
    return 'https://ipo.bigshareonline.com/IPOStatus.html';
  if (r.includes('skyline'))
    return 'https://www.bseindia.com/investors/appli_check.aspx';
  return 'https://www.bseindia.com/investors/appli_check.aspx';
}

function registrarPanUrl(registrar) {
  if (!registrar) return 'https://ris.kfintech.com/ipostatus/';
  const r = registrar.toLowerCase();
  if (r.includes('kfintech') || r.includes('kfin') || r.includes('karvy'))
    return 'https://ris.kfintech.com/ipostatus/';
  if (r.includes('link') || r.includes('intime') || r.includes('mufg'))
    return 'https://linkintime.co.in/MIPO/';
  if (r.includes('bigshare'))
    return 'https://ipo.bigshareonline.com/IPOStatus.html';
  return 'https://ris.kfintech.com/ipostatus/';
}

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-center justify-between py-3 border-b border-white/[0.03] last:border-b-0 group hover:bg-white/[0.01] transition-colors px-1 rounded-lg">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-200 text-right max-w-[55%] truncate mono">{value}</span>
    </div>
  );
}

function StatCard({ label, value, accent, icon }) {
  return (
    <div className="glass rounded-2xl p-5 text-center group hover:bg-white/[0.07] transition-all duration-300 cursor-default">
      {icon && <div className="text-lg mb-2 opacity-70">{icon}</div>}
      <div className="text-[10px] uppercase tracking-widest text-gray-500 mb-2 font-medium">{label}</div>
      <div className={`text-xl sm:text-2xl font-bold mono tracking-tight ${accent || 'text-white'}`}>{value || '—'}</div>
    </div>
  );
}

function MiniStat({ label, value, accent }) {
  return (
    <div className="glass rounded-xl p-3 text-center">
      <div className="text-[10px] uppercase tracking-wider text-gray-500 mb-1">{label}</div>
      <div className={`text-sm font-bold mono ${accent || 'text-gray-200'}`}>{value || '—'}</div>
    </div>
  );
}

function TabPill({ active, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`relative px-5 py-2.5 text-sm font-medium rounded-xl transition-all duration-300 cursor-pointer ${
        active
          ? 'bg-amber-500/15 text-amber-400 shadow-lg shadow-amber-500/10 border border-amber-500/25'
          : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.04] border border-transparent'
      }`}
    >
      {label}
    </button>
  );
}

function TimelineDot({ label, date, color, active }) {
  return (
    <div className="flex flex-col items-center gap-2 flex-1">
      <div className={`w-3 h-3 rounded-full ${active ? color : 'bg-white/10'} ring-4 ring-[#0F172A] transition-all duration-500`} />
      <div className="text-center">
        <div className="text-[10px] uppercase tracking-widest text-gray-500 font-medium">{label}</div>
        <div className={`text-xs mono font-medium ${active ? 'text-gray-200' : 'text-gray-600'}`}>{date || 'TBD'}</div>
      </div>
    </div>
  );
}

function SectionHeader({ title, badge }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">{title}</h3>
      {badge && <span className="text-[10px] mono text-amber-500/70 bg-amber-500/10 px-2.5 py-1 rounded-full">{badge}</span>}
    </div>
  );
}

export default function IPODetail() {
  const { slug } = useParams();
  const [ipo, setIpo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pan, setPan] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchDetail();
    const interval = setInterval(fetchDetail, 120000);
    return () => clearInterval(interval);
  }, [slug]);

  async function fetchDetail() {
    try {
      setError(null);
      const res = await axios.get(`${API_URL}/ipos/${slug}`);
      if (res.data.success) {
        setIpo(res.data.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load IPO');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto pt-8 px-4 sm:px-6">
        <div className="skeleton h-5 w-24 rounded-lg mb-8" />
        <div className="skeleton h-52 rounded-3xl mb-8" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-28 rounded-2xl" />)}
        </div>
        <div className="skeleton h-72 rounded-3xl mb-8" />
        <div className="skeleton h-56 rounded-3xl" />
      </div>
    );
  }

  if (error || !ipo) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center px-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-5">
          <svg className="w-8 h-8 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-white mb-1">Could not load IPO</h3>
        <p className="text-sm text-gray-500 mb-8">{error || 'No data for this IPO slug'}</p>
        <Link to="/" className="btn-gold px-7 py-3 text-sm inline-flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back to All IPOs
        </Link>
      </div>
    );
  }

  const sortedHistory = [...(ipo.gmpHistory || [])].sort((a, b) => {
    const months = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
    const p = s => { const m=s.match(/(\d+)\s+(\w+)/); if(!m)return 0; return months[m[2].toLowerCase().substring(0,3)]*100+parseInt(m[1]); };
    return p(a.date) - p(b.date);
  });

  const chartData = sortedHistory.map(h => ({ date: h.date, gmp: parseGMP(h.gmp), trend: h.trend }));

  const gmpValues = chartData.map(d => d.gmp);
  const currentGmp = gmpValues.length > 0 ? gmpValues[gmpValues.length - 1] : 0;
  const highestGmp = gmpValues.length > 0 ? Math.max(...gmpValues) : 0;
  const lowestGmp = gmpValues.length > 0 ? Math.min(...gmpValues) : 0;
  const avgGain = sortedHistory.reduce((sum, h) => sum + (parseFloat(h.gain) || 0), 0);
  const avgGainPct = sortedHistory.length > 0 ? (avgGain / sortedHistory.length).toFixed(1) : '—';
  const gmpRatio = highestGmp > 0 ? (currentGmp / highestGmp) * 100 : 0;

  const isSME = ipo.category === 'sme';
  const { upper } = parsePriceRange(ipo.priceRange);
  const estimatedListingPrice = upper > 0 && currentGmp > 0 ? upper + currentGmp : 0;
  const listingGainPct = upper > 0 && currentGmp > 0 ? ((currentGmp / upper) * 100).toFixed(1) : null;
  const lots = ipo.lotSize || 1;
  const sharesPerLot = isSME ? 1000 : (upper > 1000 ? 6 : (upper > 500 ? 7 : (upper > 100 ? 10 : 15)));
  const estimatedProfit = estimatedListingPrice > 0 && lots > 0 ? (currentGmp * lots * sharesPerLot) : 0;

  const registrar = ipo.registrar;
  const allotUrl = registrarAllotmentUrl(registrar);
  const panCheckUrl = registrarPanUrl(registrar);
  const hasSubs = ipo.subscriptionHistory?.length > 0;

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'details', label: 'Issue Details' },
    { key: 'allotment', label: 'Allotment' }
  ];

  return (
    <div className="max-w-5xl mx-auto animate-slide-up px-4 sm:px-6 pb-16">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-amber-400 transition-all duration-300 mb-8 group cursor-pointer">
        <svg className="w-4 h-4 transition-transform duration-300 group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        Back to All IPOs
      </Link>

      {/* ───── HERO ───── */}
      <div className="glass-card p-7 sm:p-10 mb-8 relative overflow-hidden">
        <div className="hero-glow bg-amber-500 w-[500px] h-[500px] -top-60 -right-40 animate-pulse-glow opacity-20" />
        <div className="hero-glow bg-purple-600 w-[350px] h-[350px] -bottom-40 -left-40 animate-pulse-glow opacity-30" style={{ animationDelay: '2.5s' }} />
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span className={`text-[11px] font-semibold px-3 py-1.5 rounded-full tracking-wide ${
              isSME
                ? 'bg-purple-500/15 text-purple-300 border border-purple-500/25'
                : 'bg-blue-500/15 text-blue-300 border border-blue-500/25'
            }`}>
              {isSME ? 'SME IPO' : 'Mainboard IPO'}
            </span>
            {sortedHistory.length > 0 && (
              <span className="flex items-center gap-2 text-[11px] text-amber-400 glass px-3 py-1.5 rounded-full">
                <span className="relative flex w-2 h-2">
                  <span className="absolute inset-0 rounded-full bg-amber-400 opacity-75 animate-ping" />
                  <span className="relative rounded-full bg-amber-400 w-2 h-2" />
                </span>
                GMP Active
              </span>
            )}
            {ipo.industry && (
              <span className="text-[11px] px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-gray-400">
                {ipo.industry}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-7">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold heading text-white leading-tight text-glow-gold">
                {ipo.name}
              </h1>
              {ipo.about && (
                <p className="text-sm text-gray-500 mt-3 max-w-2xl leading-relaxed line-clamp-2">
                  {ipo.about}
                </p>
              )}
            </div>
            {listingGainPct && (
              <div className="glass rounded-2xl px-6 py-4 text-center shrink-0 border border-emerald-500/15">
                <div className="text-[10px] uppercase tracking-widest text-gray-500 mb-1">Est. Listing Gain</div>
                <div className={`text-2xl font-bold mono ${parseFloat(listingGainPct) >= 0 ? 'gradient-green' : 'text-rose-400'}`}>
                  +{listingGainPct}%
                </div>
              </div>
            )}
          </div>

          {/* Bento Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-7">
            <StatCard label="Price Range" value={ipo.priceRange} accent="gradient-gold" />
            <StatCard label="Lot Size" value={ipo.lotSize ? `${ipo.lotSize}` : null} accent="gradient-purple" icon={<svg className="w-5 h-5 mx-auto text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7C5 4 4 5 4 7z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 2v4M8 2v4" /></svg>} />
            <StatCard label="Min Investment" value={ipo.minInvestment} icon={<svg className="w-5 h-5 mx-auto text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 2v20M17 7l-5-5-5 5" /></svg>} />
            <StatCard label={isSME ? 'SME' : 'Mainboard'} value={ipo.listingAt || (isSME ? 'SME' : 'Mainboard')} accent="gradient-green" icon={<svg className="w-5 h-5 mx-auto text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11m16-11v11" /></svg>} />
          </div>

          {/* Timeline Stepper */}
          <div className="pt-6 border-t border-white/[0.05]">
            <div className="flex items-start justify-between gap-2 relative">
              <div className="absolute top-1.5 left-0 right-0 h-[2px] bg-white/[0.06] -z-0" />
              <TimelineDot label="Open" date={ipo.openDate} active={!!ipo.openDate} color="bg-gray-400" />
              <TimelineDot label="Close" date={ipo.closeDate} active={!!ipo.closeDate} color="bg-gray-400" />
              <TimelineDot label="Allotment" date={ipo.allotmentDate} active={!!ipo.allotmentDate} color="bg-amber-400" />
              <TimelineDot label="Listing" date={ipo.listingDate} active={!!ipo.listingDate} color="bg-emerald-400" />
            </div>
          </div>
        </div>
      </div>

      {/* ───── TABS ───── */}
      <div className="flex gap-2 mb-8 overflow-x-auto pb-1">
        {tabs.map(t => (
          <TabPill key={t.key} active={activeTab === t.key} label={t.label} onClick={() => setActiveTab(t.key)} />
        ))}
      </div>

      {/* ════════════════ OVERVIEW TAB ════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Listing Gain */}
          {estimatedListingPrice > 0 && (
            <div className="glass-card p-7 sm:p-9 relative overflow-hidden">
              <div className="hero-glow bg-emerald-500 w-[350px] h-[350px] -top-24 -right-24 animate-pulse-glow opacity-30" />
              <div className="relative z-10">
                <SectionHeader title="Listing Gain Calculator" badge={`${lots} Lot${lots > 1 ? 's' : ''}`} />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                  <MiniStat label="Upper Band" value={`₹${upper}`} accent="text-white" />
                  <MiniStat label="Current GMP" value={`₹${currentGmp}`} accent={currentGmp > 0 ? 'text-emerald-400' : 'text-gray-500'} />
                  <MiniStat label="Est. Listing" value={`₹${estimatedListingPrice}`} accent="text-amber-400" />
                  <MiniStat label="Profit / Lot" value={`+₹${estimatedProfit.toLocaleString()}`} accent="text-emerald-400" />
                </div>
                <div className="glass rounded-2xl bg-gradient-to-r from-emerald-500/5 to-transparent p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Per Lot Calculation</span>
                    <span className="text-xs text-gray-600 mono">{lots} lot{lots > 1 ? 's' : ''} × {sharesPerLot} shares × ₹{currentGmp} GMP</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* GMP Performance */}
          <div className="glass-card p-7 sm:p-9 relative overflow-hidden">
            <div className="hero-glow bg-purple-600 w-[300px] h-[300px] -bottom-32 -left-32 animate-pulse-glow opacity-40" style={{ animationDelay: '1.8s' }} />
            <div className="relative z-10">
              <SectionHeader title="GMP Performance" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-7">
                <div className="text-center">
                  <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Current GMP</div>
                  <div className={`text-3xl font-bold mono ${currentGmp > 0 ? 'gradient-green' : 'text-gray-500'}`}>₹{currentGmp}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Highest</div>
                  <div className="text-3xl font-bold mono gradient-gold">₹{highestGmp}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Lowest</div>
                  <div className="text-3xl font-bold mono gradient-purple">₹{lowestGmp}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Avg Gain</div>
                  <div className={`text-3xl font-bold mono ${parseFloat(avgGainPct) >= 0 ? 'gradient-green' : 'text-rose-400'}`}>{avgGainPct}%</div>
                </div>
              </div>

              {/* Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-xs text-gray-500 mb-2.5">
                  <span>Current vs Highest</span>
                  <span className="mono text-amber-400 font-medium">{gmpRatio.toFixed(0)}%</span>
                </div>
                <div className="progress-bar h-2 rounded-full bg-white/[0.05]">
                  <div className="progress-fill bg-gradient-to-r from-amber-600 via-amber-500 to-amber-400 rounded-full" style={{ width: `${gmpRatio}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Subscription */}
          {hasSubs && <SubscriptionCard history={ipo.subscriptionHistory} />}

          {/* Chart */}
          {chartData.length > 1 && (
            <div className="glass-card p-7 sm:p-9">
              <SectionHeader title="GMP Trend" badge={`${chartData.length} points`} />
              <div className="h-72 sm:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -10, bottom: 8 }}>
                    <defs>
                      <linearGradient id="gmpGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.3} />
                        <stop offset="50%" stopColor="#F59E0B" stopOpacity={0.1} />
                        <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.03)" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: '#475569', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                      axisLine={false}
                      tickLine={false}
                      angle={-25}
                      textAnchor="end"
                      height={55}
                    />
                    <YAxis
                      tick={{ fill: '#475569', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                      axisLine={false}
                      tickLine={false}
                      width={55}
                      domain={['auto', 'auto']}
                    />
                    <Tooltip
                      contentStyle={{
                        background: 'rgba(15,23,42,0.96)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: '14px',
                        backdropFilter: 'blur(16px)',
                        fontSize: '13px',
                        fontFamily: 'JetBrains Mono, monospace',
                        boxShadow: '0 12px 48px rgba(0,0,0,0.5)',
                        padding: '10px 14px'
                      }}
                      labelStyle={{ color: '#94A3B8', marginBottom: 4, fontSize: 11 }}
                      itemStyle={{ color: '#F59E0B' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="gmp"
                      stroke="#F59E0B"
                      strokeWidth={2.5}
                      fill="url(#gmpGradient)"
                      dot={{ fill: '#F59E0B', r: 3.5, stroke: '#0F172A', strokeWidth: 2 }}
                      activeDot={{ fill: '#FBBF24', r: 6, stroke: '#0F172A', strokeWidth: 2.5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-5 mt-5 text-xs text-gray-600">
                <span className="flex items-center gap-2">
                  <span className="w-3 h-0.5 bg-amber-400 rounded-full" /> GMP
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 ring-1 ring-amber-400/30" /> Entry
                </span>
                <span className="text-gray-700">Latest: ₹{currentGmp}</span>
              </div>
            </div>
          )}

          {/* History Table */}
          {sortedHistory.length > 0 && (
            <div className="glass-card p-7 sm:p-9">
              <SectionHeader title="GMP History" />
              <div className="overflow-x-auto -mx-7 sm:-mx-9">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.04]">
                      <th className="text-left text-[11px] text-gray-600 font-semibold uppercase tracking-wider px-7 py-3.5">Date</th>
                      <th className="text-right text-[11px] text-gray-600 font-semibold uppercase tracking-wider px-7 py-3.5">GMP</th>
                      <th className="text-right text-[11px] text-gray-600 font-semibold uppercase tracking-wider px-7 py-3.5">Gain %</th>
                      <th className="text-right text-[11px] text-gray-600 font-semibold uppercase tracking-wider px-7 py-3.5">Trend</th>
                      <th className="text-right text-[11px] text-gray-600 font-semibold uppercase tracking-wider px-7 py-3.5">Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedHistory.slice().reverse().map((h, i) => {
                      const gmp = parseGMP(h.gmp);
                      const up = isUpTrend(h.trend);
                      const down = isDownTrend(h.trend);
                      const color = up ? 'text-emerald-400' : down ? 'text-rose-400' : 'text-amber-400';
                      const arrow = up ? '\u2191' : down ? '\u2193' : '\u2192';
                      return (
                        <tr key={i} className="border-b border-white/[0.015] hover:bg-white/[0.015] transition-colors">
                          <td className="px-7 py-4 text-gray-300 mono text-xs">{h.date}</td>
                          <td className={`px-7 py-4 text-right font-mono text-sm font-medium ${color}`}>₹{gmp}</td>
                          <td className={`px-7 py-4 text-right mono text-xs font-medium ${color}`}>{h.gain || '—'}</td>
                          <td className="px-7 py-4 text-right text-xs text-gray-500 mono">{arrow} {h.trend || '—'}</td>
                          <td className="px-7 py-4 text-right text-xs text-gray-600 mono">{formatTime12Hour(h.lastUpdated)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ════════════════ ISSUE DETAILS TAB ════════════════ */}
      {activeTab === 'details' && (
        <div className="space-y-8">
          {ipo.about && (
            <div className="glass-card p-7 sm:p-9 relative overflow-hidden">
              <div className="hero-glow bg-blue-500 w-[250px] h-[250px] -top-28 -left-20 animate-pulse-glow opacity-30" />
              <div className="relative z-10">
                <SectionHeader title="About the Company" />
                <p className="text-sm text-gray-300 leading-relaxed">{ipo.about}</p>
              </div>
            </div>
          )}

          <div className="glass-card p-7 sm:p-9">
            <SectionHeader title="Issue Details" />
            <div className="divide-y divide-white/[0.03]">
              <InfoRow label="Industry" value={ipo.industry} />
              <InfoRow label="Issue Size" value={ipo.issueSize} />
              <InfoRow label="Fresh Issue" value={ipo.freshIssue} />
              <InfoRow label="OFS (Offer for Sale)" value={ipo.ofs} />
              <InfoRow label="Price Band" value={ipo.priceRange} />
              <InfoRow label="Lot Size" value={ipo.lotSize ? `${ipo.lotSize} shares` : null} />
              <InfoRow label="Face Value" value={ipo.faceValue} />
              <InfoRow label="Min Investment (Retail)" value={ipo.minInvestment} />
              <InfoRow label="Listing Exchange" value={ipo.listingAt} />
              <InfoRow label="Market Cap (Upper Band)" value={ipo.marketCap} />
              <InfoRow label="P/E Ratio" value={ipo.peRatio} />
              <InfoRow label="Lead Manager" value={ipo.leadManager} />
              <InfoRow label="Registrar" value={ipo.registrar} />
            </div>
          </div>

          {(ipo.reservationQib || ipo.reservationRetail || ipo.reservationNii) && (
            <div className="glass-card p-7 sm:p-9">
              <SectionHeader title="Reservation Quotas" />
              <div className="grid grid-cols-3 gap-4">
                <div className="glass rounded-2xl p-5 text-center hover:bg-white/[0.05] transition-all duration-300">
                  <div className="text-[10px] uppercase tracking-widest text-blue-400 mb-2 font-semibold">QIB</div>
                  <div className="text-3xl font-bold mono text-blue-400">{ipo.reservationQib}</div>
                </div>
                <div className="glass rounded-2xl p-5 text-center hover:bg-white/[0.05] transition-all duration-300">
                  <div className="text-[10px] uppercase tracking-widest text-emerald-400 mb-2 font-semibold">Retail</div>
                  <div className="text-3xl font-bold mono text-emerald-400">{ipo.reservationRetail}</div>
                </div>
                <div className="glass rounded-2xl p-5 text-center hover:bg-white/[0.05] transition-all duration-300">
                  <div className="text-[10px] uppercase tracking-widest text-purple-400 mb-2 font-semibold">NII / HNI</div>
                  <div className="text-3xl font-bold mono text-purple-400">{ipo.reservationNii}</div>
                </div>
              </div>
            </div>
          )}

          <div className="glass-card p-7 sm:p-9">
            <SectionHeader title="IPO Timeline" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <MiniStat label="Open Date" value={ipo.openDate} />
              <MiniStat label="Close Date" value={ipo.closeDate} />
              <MiniStat label="Allotment Date" value={ipo.allotmentDate} accent="text-amber-400" />
              <MiniStat label="Listing Date" value={ipo.listingDate} accent="text-emerald-400" />
            </div>
          </div>
        </div>
      )}

      {/* ════════════════ ALLOTMENT TAB ════════════════ */}
      {activeTab === 'allotment' && (
        <div className="space-y-8">
          <div className="glass-card p-7 sm:p-9 relative overflow-hidden">
            <div className="hero-glow bg-amber-500 w-[350px] h-[350px] -top-32 -right-20 animate-pulse-glow opacity-30" />
            <div className="relative z-10">
              <SectionHeader title="Allotment Status" />

              {registrar ? (
                <div className="glass rounded-2xl p-5 mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                  <span className="text-sm text-gray-400">Registrar:</span>
                  <span className="text-sm text-white font-semibold">{registrar}</span>
                </div>
              ) : (
                <div className="glass rounded-2xl p-5 mb-6">
                  <p className="text-sm text-gray-500">Registrar information not available. Use the links below to check allotment status on BSE.</p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <a href={allotUrl} target="_blank" rel="noopener noreferrer"
                  className="btn-glass inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-medium rounded-xl hover:bg-white/10 transition-all duration-300 cursor-pointer">
                  <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                  Registrar Allotment Page
                </a>
                <a href="https://www.bseindia.com/investors/appli_check.aspx" target="_blank" rel="noopener noreferrer"
                  className="btn-glass inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-medium rounded-xl hover:bg-white/10 transition-all duration-300 cursor-pointer">
                  <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                  BSE Allotment Page (Fallback)
                </a>
              </div>

              <div className="glass rounded-2xl p-6 border border-amber-500/10">
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">Check Allotment by PAN</span>
                </div>
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="ABCDE1234F"
                    value={pan}
                    onChange={e => setPan(e.target.value.toUpperCase())}
                    maxLength={10}
                    className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-gray-200 placeholder-gray-700 focus:outline-none focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/20 font-mono uppercase tracking-wider transition-all duration-300"
                  />
                  <a
                    href={panCheckUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold px-6 py-3 text-sm font-semibold shrink-0 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
                    Check
                  </a>
                </div>
                <p className="text-[11px] text-gray-600 mt-4 leading-relaxed">
                  Enter your PAN and click Check. You will be redirected to the registrar's allotment portal.
                  If that page does not load, use the BSE fallback link above.
                </p>
              </div>
            </div>
          </div>

          <div className="glass-card p-7 sm:p-9">
            <SectionHeader title="Key Dates" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <MiniStat label="Open" value={ipo.openDate} />
              <MiniStat label="Close" value={ipo.closeDate} />
              <MiniStat label="Allotment" value={ipo.allotmentDate} accent="text-amber-400" />
              <MiniStat label="Listing" value={ipo.listingDate} accent="text-emerald-400" />
            </div>
          </div>
        </div>
      )}

      <div className="mt-12 text-center">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-amber-400 transition-all duration-300 group cursor-pointer">
          <svg className="w-4 h-4 transition-transform duration-300 group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back to All IPOs
        </Link>
      </div>
    </div>
  );
}
