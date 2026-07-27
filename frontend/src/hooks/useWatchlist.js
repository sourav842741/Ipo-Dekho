import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'ipo_watchlist';

function getStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function useWatchlist() {
  const [watchlist, setWatchlist] = useState(getStored);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlist));
  }, [watchlist]);

  const toggle = useCallback((slug) => {
    setWatchlist(prev =>
      prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug]
    );
  }, []);

  const isWatchlisted = useCallback((slug) => watchlist.includes(slug), [watchlist]);

  return { watchlist, toggle, isWatchlisted };
}
