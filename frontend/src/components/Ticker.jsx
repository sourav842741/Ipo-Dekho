import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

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

export default function Ticker() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    async function fetchTicker() {
      try {
        const res = await axios.get(`${API_URL}/ipos`);
        if (res.data.success) {
          const data = res.data.data.map(ipo => {
            const latest = getLatest(ipo.gmpHistory);
            const gmp = latest ? parseGMP(latest.gmp) : 0;
            return {
              name: ipo.name,
              gmp,
              trend: latest?.trend || '',
              isUp: latest?.trend?.includes('🟢')
            };
          }).filter(item => item.gmp > 0);
          setItems(data);
        }
      } catch { /* silent fail */ }
    }
    fetchTicker();
    const interval = setInterval(fetchTicker, 120000);
    return () => clearInterval(interval);
  }, []);

  if (items.length === 0) return null;

  const doubled = [...items, ...items];

  return (
    <div className="fixed top-16 left-0 right-0 z-40 overflow-hidden border-b border-white/5 bg-slate-950/80 backdrop-blur-md py-2">
      <div className="ticker-track flex">
        <div className="flex">
          {doubled.map((item, i) => (
            <div key={i} className="flex items-center gap-2.5 px-5 whitespace-nowrap">
              <span className="text-sm font-medium text-gray-300">{item.name}</span>
              <span className={`text-sm mono font-medium ${item.isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                ₹{item.gmp}
              </span>
              <span className="text-xs">{item.isUp ? '🟢' : '🔴'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
