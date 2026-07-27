function parseSub(val) {
  if (!val) return 0;
  const n = parseFloat(val.replace(/[×xX,]/g, ''));
  return isNaN(n) ? 0 : n;
}

const CATEGORIES = [
  { key: 'qib', label: 'QIB', color: 'from-blue-500 to-blue-400' },
  { key: 'hni', label: 'HNI', color: 'from-purple-500 to-purple-400' },
  { key: 'retail', label: 'Retail', color: 'from-emerald-500 to-emerald-400' }
];

function SubBar({ label, value, max, color }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-14 text-[11px] text-gray-500 shrink-0">{label}</span>
      <div className="flex-1 h-5 rounded-full bg-white/5 overflow-hidden relative">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-700`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
      <span className="w-16 text-right text-xs mono font-medium text-gray-300">{value.toFixed(2)}x</span>
    </div>
  );
}

export default function SubscriptionCard({ history }) {
  const sorted = [...(history || [])].sort((a, b) => a.day - b.day);
  if (sorted.length === 0) return null;

  const allValues = sorted.flatMap(s => CATEGORIES.map(c => parseSub(s[c.key])));
  const globalMax = Math.max(...allValues, 0.01);

  return (
    <div className="glass-card p-6 sm:p-8 mb-6">
      <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-5">
        Day-wise Subscription
      </h3>

      <div className="space-y-5">
        {sorted.map((s, idx) => {
          const values = CATEGORIES.map(c => ({ ...c, value: parseSub(s[c.key]) }));
          const dayMax = Math.max(...values.map(v => v.value), 0.01);
          return (
            <div key={s.day} className="animate-slide-up" style={{ animationDelay: `${idx * 0.1}s` }}>
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-semibold heading text-white">Day {s.day}</span>
                  {s.date && <span className="text-xs text-gray-500 mono">{s.date}</span>}
                </div>
                <span className="text-sm mono font-bold text-amber-400">
                  {parseSub(s.total) > 0 ? `${parseSub(s.total).toFixed(2)}x` : ''}
                </span>
              </div>

              <div className="space-y-1.5 pl-1">
                {values.map(v => (
                  <SubBar key={v.key} label={v.label} value={v.value} max={dayMax} color={v.color} />
                ))}
              </div>

              {idx < sorted.length - 1 && <div className="border-t border-white/5 mt-4" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
