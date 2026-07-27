const express = require('express');
const router = express.Router();
const {
  getAllIPOs,
  getIPOBySlug,
  getIPOHistory,
  triggerScrape
} = require('../controllers/ipoController');
const { scrapeAllIPOs } = require('../scrapers/ipoScraper');

router.get('/', getAllIPOs);
router.post('/scrape', triggerScrape);
router.get('/:slug', getIPOBySlug);
router.get('/:slug/history', getIPOHistory);

module.exports = router;
