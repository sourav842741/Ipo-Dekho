const IPO = require('../models/IPO');
const { scrapeAllIPOs } = require('../scrapers/ipoScraper');

exports.getAllIPOs = async (req, res) => {
  try {
    const filter = {};
    if (req.query.category) {
      filter.category = req.query.category;
    }

    const ipos = await IPO.find(filter)
      .select({
        name: 1,
        slug: 1,
        gmpUrl: 1,
        category: 1,
        priceRange: 1,
        lotSize: 1,
        openDate: 1,
        closeDate: 1,
        lastScrapedAt: 1,
        gmpHistory: { $slice: -1 },
        subscriptionHistory: 1
      })
      .sort({ lastScrapedAt: -1 });

    res.json({ success: true, count: ipos.length, data: ipos });
  } catch (err) {
    console.error('[API] Error fetching IPOs:', err.message);
    res.status(500).json({ success: false, error: 'Failed to fetch IPOs' });
  }
};

exports.getIPOBySlug = async (req, res) => {
  try {
    const ipo = await IPO.findOne({ slug: req.params.slug });
    if (!ipo) {
      return res.status(404).json({ success: false, error: 'IPO not found' });
    }
    res.json({ success: true, data: ipo });
  } catch (err) {
    console.error('[API] Error fetching IPO:', err.message);
    res.status(500).json({ success: false, error: 'Failed to fetch IPO' });
  }
};

exports.getIPOHistory = async (req, res) => {
  try {
    const ipo = await IPO.findOne({ slug: req.params.slug });
    if (!ipo) {
      return res.status(404).json({ success: false, error: 'IPO not found' });
    }
    const history = (ipo.gmpHistory || []).sort((a, b) => {
      const months = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
      const parseDate = s => { const m=s.match(/(\d+)\s+(\w+)/); if(!m)return 0; const d=parseInt(m[1]),mo=months[m[2].toLowerCase().substring(0,3)]; return mo*100+d; };
      return parseDate(a.date) - parseDate(b.date);
    });
    res.json({ success: true, data: history });
  } catch (err) {
    console.error('[API] Error fetching history:', err.message);
    res.status(500).json({ success: false, error: 'Failed to fetch history' });
  }
};

exports.triggerScrape = async (req, res) => {
  try {
    console.log('[API] Manual scrape triggered');
    const result = await scrapeAllIPOs();
    res.json({ success: true, message: 'Scrape completed', data: result });
  } catch (err) {
    console.error('[API] Manual scrape failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
};
