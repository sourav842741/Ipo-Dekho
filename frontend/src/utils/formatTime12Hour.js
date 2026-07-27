export function formatTime12Hour(time) {
  if (!time) return '—';
  let hours, minutes;
  if (time.includes(':')) {
    [hours, minutes] = time.split(':').map(Number);
  } else {
    const d = new Date(time);
    if (isNaN(d)) return time;
    hours = d.getHours();
    minutes = d.getMinutes();
  }
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 || 12;
  return `${h12}:${String(minutes).padStart(2, '0')} ${ampm}`;
}

export function isUpTrend(trend) {
  if (!trend) return null;
  return trend.includes('🟢') || trend === 'up' || trend?.toLowerCase() === 'up';
}

export function isDownTrend(trend) {
  if (!trend) return null;
  return trend.includes('🔴') || trend === 'down' || trend?.toLowerCase() === 'down';
}

export function trendColor(trend) {
  if (isUpTrend(trend)) return 'emerald';
  if (isDownTrend(trend)) return 'rose';
  return null;
}
