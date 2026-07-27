import { Link } from 'react-router-dom';
import { formatTime12Hour, isUpTrend, isDownTrend } from '../utils/formatTime12Hour';
import { parsePriceRange } from '../utils/parsePriceRange';

function parseGMP(gmpStr) {
  const num = gmpStr.replace(/[₹,\s]/g, '');
  return parseFloat(num) || 0;
}

function getLatest(gmpHistory) {
  if (!gmpHistory || gmpHistory.length === 0) return null;
  const sorted = [...gmpHistory].sort((a, b) => {
    const months = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
    const p = s => { const m=s.match(/(\d+)\s+(\w+)/); if(!m)return 0; return months[m[2].toLowerCase().substring(0,3)]*100+parseInt(m[1]); };
    return p(a.date) - p(b.date);
  });
  return sorted[sorted.length - 1];
}

function getDailyChange(gmpHistory) {
  if (!gmpHistory || gmpHistory.length < 2) return null;
  const sorted = [...gmpHistory].sort((a, b) => {
    const months = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
    const p = s => { const m=s.match(/(\d+)\s+(\w+)/); if(!m)return 0; return months[m[2].toLowerCase().substring(0,3)]*100+parseInt(m[1]); };
    return p(a.date) - p(b.date);
  });
  const curr = parseGMP(sorted[sorted.length - 1].gmp);
  const prev = parseGMP(sorted[sorted.length - 2].gmp);
  return curr - prev;
}

export default function IPOCard({ ipo, isWatchlisted, onToggleWatchlist }) {
  const latest = getLatest(ipo.gmpHistory);
  const gmpValue = latest ? parseGMP(latest.gmp) : 0;
  const dailyChange = getDailyChange(ipo.gmpHistory);
  const hasMultiple = (ipo.gmpHistory?.length || 0) >= 2;
  const isSME = ipo.category === 'sme';
  const up = isUpTrend(latest?.trend);
  const down = isDownTrend(latest?.trend);
  const hasTrend = up || down;
  const { upper } = parsePriceRange(ipo.priceRange);
  const listingPrice = upper > 0 && gmpValue > 0 ? upper + gmpValue : 0;
  const listingGainPct = upper > 0 && gmpValue > 0 ? ((gmpValue / upper) * 100).toFixed(1) : null;

  return (
    <div className="glass-card block h-full relative overflow-hidden group">
      {/* Accent strip */}
      <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${
        hasTrend
          ? up ? 'bg-emerald-400' : 'bg-rose-400'
          : gmpValue > 0 ? 'bg-amber-400/50' : 'bg-white/5'
      }`} />

      {/* Star button */}
      {onToggleWatchlist && (
        <button
          onClick={e => { e.preventDefault(); onToggleWatchlist(ipo.slug); }}
          className="absolute top-3 right-3 z-10 p-1 rounded-lg transition-all hover:bg-white/10"
        >
          <svg className={`w-4 h-4 transition-colors ${isWatchlisted ? 'text-amber-400 fill-amber-400' : 'text-gray-600 fill-transparent hover:text-gray-400'}`} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
        </button>
      )}

      <Link to={`/ipo/${ipo.slug}`} className="block p-5">
        {/* Top row: category badge + Live badge */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
              isSME
                ? 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
                : 'bg-blue-500/10 text-blue-300 border border-blue-500/20'
            }`}>
              {isSME ? 'SME' : 'Mainboard'}
            </span>
            {ipo.gmpHistory?.length > 0 && (
              <span className="flex items-center gap-1 text-[10px] text-amber-400 glass px-2 py-0.5 rounded-full border border-amber-400/15">
                <span className="relative flex w-1.5 h-1.5">
                  <span className="absolute inset-0 rounded-full bg-amber-400 opacity-75 animate-ping" />
                  <span className="relative rounded-full bg-amber-400 w-1.5 h-1.5" />
                </span>
                Live
              </span>
            )}
          </div>
        </div>

        {/* IPO name + GMP */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-white truncate leading-tight mb-1">{ipo.name}</h3>
            {ipo.priceRange && (
              <div className="text-xs text-gray-600">
                Range: <span className="mono text-gray-500">{ipo.priceRange}</span>
              </div>
            )}
          </div>

          <div className="text-right shrink-0">
            <div className={`text-2xl font-bold mono leading-none tracking-tight ${
              hasTrend
                ? up ? 'text-emerald-400' : 'text-rose-400'
                : gmpValue > 0 ? 'text-amber-400' : 'text-gray-600'
            }`}>
              ₹{gmpValue > 0 ? gmpValue : '—'}
            </div>

            <div className="mt-1.5">
              {dailyChange !== null && dailyChange !== 0 ? (
                <div className={`flex items-center justify-end gap-0.5 text-xs font-medium mono ${
                  dailyChange > 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}>
                  {dailyChange > 0 ? (
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
                  ) : (
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
                  )}
                  ₹{Math.abs(dailyChange)}
                </div>
              ) : gmpValue > 0 ? (
                <div className="text-xs text-gray-600 mono">New</div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Price range + Lot size + Listing estimate */}
        <div className="flex items-center gap-3 mt-3 pt-3 border-t border-white/5 text-xs">
          {ipo.priceRange && (
            <div className="flex items-center gap-1.5 text-gray-500">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <span className="mono text-gray-400">{ipo.priceRange}</span>
            </div>
          )}
          {ipo.lotSize && (
            <div className="flex items-center gap-1.5 text-gray-500">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" /></svg>
              <span className="mono text-gray-400">{ipo.lotSize} lots</span>
            </div>
          )}
          {listingGainPct && (
            <div className={`ml-auto font-medium mono ${parseFloat(listingGainPct) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              +{listingGainPct}%
            </div>
          )}
        </div>

        {/* Dates row */}
        <div className="flex items-center gap-1.5 text-xs border-t border-white/5 pt-3 mt-3">
          <svg className="w-3.5 h-3.5 shrink-0 text-amber-400/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {ipo.openDate && ipo.closeDate ? (
            <span className="text-gray-400">
              <span className="text-gray-500">Open:</span> <span className="mono text-gray-300">{ipo.openDate}</span>
              <span className="text-gray-600 mx-1">→</span>
              <span className="text-gray-500">Close:</span> <span className="mono text-gray-300">{ipo.closeDate}</span>
            </span>
          ) : (
            <span className="text-gray-600">Dates TBA</span>
          )}
          <span className="ml-auto text-gray-600 text-[10px]">
            {latest?.lastUpdated && (
              <span className="flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                {formatTime12Hour(latest.lastUpdated)}
              </span>
            )}
          </span>
        </div>
      </Link>
    </div>
  );
}
