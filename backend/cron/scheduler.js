const cron = require('node-cron');
const { scrapeAllIPOs } = require('../scrapers/ipoScraper');
const mongoose = require('mongoose');

const CONFIG_KEY = 'lastScrapeAt';

async function getLastScrapeTime() {
  try {
    const doc = await mongoose.connection.db.collection('config').findOne({ key: CONFIG_KEY });
    return doc ? new Date(doc.value).getTime() : 0;
  } catch {
    return 0;
  }
}

async function setLastScrapeTime() {
  try {
    await mongoose.connection.db.collection('config').updateOne(
      { key: CONFIG_KEY },
      { $set: { key: CONFIG_KEY, value: new Date().toISOString() } },
      { upsert: true }
    );
  } catch {}
}

async function runScheduledScrape() {
  const INTERVAL_MS = 30 * 60 * 1000;
  const lastRun = await getLastScrapeTime();
  const now = Date.now();

  if (now - lastRun < INTERVAL_MS) {
    const remaining = Math.round((INTERVAL_MS - (now - lastRun)) / 1000);
    console.log(`[Cron] Skipping — last run was ${Math.round((now - lastRun) / 1000)}s ago, next in ${remaining}s`);
    return;
  }

  console.log('[Cron] Triggering scheduled scrape');
  try {
    const result = await scrapeAllIPOs();
    await setLastScrapeTime();
    console.log(`[Cron] Scheduled scrape completed: ${result.success}/${result.total}`);
  } catch (err) {
    console.error('[Cron] Scheduled scrape failed:', err.message);
  }
}

function startScheduler() {
  console.log('[Cron] Starting IPO scrape scheduler (every 30 minutes, DB-backed)');

  cron.schedule('*/5 * * * *', runScheduledScrape);

  console.log('[Cron] Running initial scrape on startup');
  runScheduledScrape();
}

module.exports = { startScheduler };
