const mongoose = require('mongoose');

const gmpEntrySchema = new mongoose.Schema({
  date: { type: String, required: true },
  gmp: { type: String, default: '' },
  trend: { type: String, default: '' },
  gain: { type: String, default: '' },
  lastUpdated: { type: String, default: '' },
  scrapedAt: { type: Date, default: Date.now }
}, { _id: false });

const subscriptionEntrySchema = new mongoose.Schema({
  day: { type: Number, required: true },
  date: { type: String, required: true },
  qib: { type: String, default: '' },
  hni: { type: String, default: '' },
  retail: { type: String, default: '' },
  total: { type: String, default: '' },
  scrapedAt: { type: Date, default: Date.now }
}, { _id: false });

const ipoSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  gmpUrl: { type: String, default: '' },
  category: { type: String, enum: ['mainboard', 'sme'], default: 'mainboard' },
  priceRange: { type: String, default: '' },
  lotSize: { type: Number, default: null },
  openDate: { type: String, default: '' },
  closeDate: { type: String, default: '' },
  listingDate: { type: String, default: '' },
  allotmentDate: { type: String, default: '' },
  gmpHistory: [gmpEntrySchema],
  subscriptionHistory: [subscriptionEntrySchema],
  registrar: { type: String, default: '' },
  registrarUrl: { type: String, default: '' },
  about: { type: String, default: '' },
  industry: { type: String, default: '' },
  issueSize: { type: String, default: '' },
  freshIssue: { type: String, default: '' },
  ofs: { type: String, default: '' },
  minInvestment: { type: String, default: '' },
  faceValue: { type: String, default: '' },
  listingAt: { type: String, default: '' },
  leadManager: { type: String, default: '' },
  reservationQib: { type: String, default: '' },
  reservationRetail: { type: String, default: '' },
  reservationNii: { type: String, default: '' },
  marketCap: { type: String, default: '' },
  peRatio: { type: String, default: '' },
  lastScrapedAt: { type: Date, default: null }
}, { timestamps: true });

ipoSchema.index({ slug: 1 }, { unique: true });
ipoSchema.index({ category: 1 });
ipoSchema.index({ 'gmpHistory.lastUpdated': -1 });

module.exports = mongoose.model('IPO', ipoSchema);
