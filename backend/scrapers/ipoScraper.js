const axios = require('axios');
const cheerio = require('cheerio');
const IPO = require('../models/IPO');

const BASE_URL = 'https://ipowatch.in';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

const BROWSER_HEADERS = {
  'User-Agent': USER_AGENT,
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9,hi;q=0.8',
  'Accept-Encoding': 'gzip, deflate, br',
  'Cache-Control': 'no-cache',
  'Pragma': 'no-cache',
  'Sec-Ch-Ua': '"Google Chrome";v="125", "Chromium";v="125", "Not.A/Brand";v="24"',
  'Sec-Ch-Ua-Mobile': '?0',
  'Sec-Ch-Ua-Platform': '"Windows"',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1',
  'Upgrade-Insecure-Requests': '1',
  'Referer': 'https://www.google.com/'
};

const httpClient = axios.create({
  timeout: 30000,
  headers: BROWSER_HEADERS
});

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const { data } = await httpClient.get(url);
      return data;
    } catch (err) {
      const status = err.response?.status;
      const isRetryable = !status || status === 522 || status === 503 || status === 502 || status === 429 || err.code === 'ECONNABORTED';
      if (attempt < retries && isRetryable) {
        const delay = 3000 * attempt;
        console.log(`[Scraper] Retry ${attempt}/${retries} for ${url} after ${delay}ms (${err.message})`);
        await sleep(delay);
      } else {
        throw err;
      }
    }
  }
}

function normalizeUrl(href) {
  if (href.startsWith('http')) return href;
  const path = href.startsWith('/') ? href : '/' + href;
  return `https://ipowatch.in${path}`;
}

function cleanIPOName(rawText) {
  return rawText
    .replace(/[▲▼]/g, '')
    .replace(/\+₹?[\d,]+$/, '')
    .trim();
}

function extractSlugFromUrl(url) {
  const normalized = normalizeUrl(url);
  const path = new URL(normalized).pathname;
  const match = path.match(/\/([^/]+)-ipo-gmp-grey-market-premium/);
  return match ? match[1] : null;
}

async function fetchIPOList() {
  console.log('[Scraper] Fetching IPO list from', BASE_URL);
  const data = await fetchWithRetry(BASE_URL);
  const $ = cheerio.load(data);
  const ipos = [];
  const seenSlugs = new Set();

  const links = $('.gmp-ticker-list a, nav a, .menu-item a, a[href*="ipo-gmp"]');
  links.each((_, el) => {
    const href = $(el).attr('href');
    const rawText = $(el).text().trim();
    if (!href || !rawText) return;
    if (!href.includes('-ipo-gmp-grey-market-premium')) return;

    const gmpUrl = normalizeUrl(href);
    const slug = extractSlugFromUrl(gmpUrl);
    if (!slug || seenSlugs.has(slug)) return;
    seenSlugs.add(slug);

    const name = cleanIPOName(rawText);
    const category = name.toLowerCase().includes('sme') ? 'sme' : 'mainboard';
    ipos.push({ name, slug, gmpUrl, category });
  });

  if (ipos.length === 0) {
    const allLinks = $('a[href]');
    allLinks.each((_, el) => {
      const href = $(el).attr('href');
      const rawText = $(el).text().trim();
      if (!href || !rawText) return;
      if (!href.includes('-ipo-gmp-grey-market-premium')) return;

      const gmpUrl = normalizeUrl(href);
      const slug = extractSlugFromUrl(gmpUrl);
      if (!slug || seenSlugs.has(slug)) return;
      seenSlugs.add(slug);

      const name = cleanIPOName(rawText);
      const category = name.toLowerCase().includes('sme') ? 'sme' : 'mainboard';
      ipos.push({ name, slug, gmpUrl, category });
    });
  }

  console.log(`[Scraper] Found ${ipos.length} IPOs`);
  return ipos;
}

async function scrapeIPODetail(ipo) {
  console.log(`[Scraper] Scraping detail for ${ipo.name} (${ipo.slug})`);
  const data = await fetchWithRetry(ipo.gmpUrl);
  const $ = cheerio.load(data);

  let openDate = '';
  let closeDate = '';
  let registrar = '';
  let registrarUrl = '';
  let listingDate = '';
  let priceRange = '';
  let lotSize = null;

  function extractLabelValueRows(context) {
    context.find('tr').each((_, row) => {
      const cols = $(row).find('td, th');
      if (cols.length < 2) return;
      const label = $(cols[0]).text().trim().toLowerCase();
      const val = $(cols[1]).text().trim();
      if (!val) return;
      if (/ipo\s*open/.test(label) && !openDate) openDate = val;
      if (/ipo\s*close/.test(label) && !closeDate) closeDate = val;
      if (/listing\s*date/.test(label) && !listingDate) listingDate = val;
      if (/registrar/.test(label) && !registrar) {
        registrar = val;
        const link = $(cols[1]).find('a');
        if (link.length > 0) {
          let href = link.attr('href');
          if (href) {
            if (!href.startsWith('http')) href = 'https:' + href;
            registrarUrl = href;
          }
        }
      }
      if (/(?:ipo\s*)?price/.test(label) && !priceRange) {
        priceRange = val.replace(/per\s*share/i, '').trim();
      }
      if (/lot/.test(label) && !lotSize) {
        const lm = val.match(/(\d+)/);
        if (lm) lotSize = parseInt(lm[1], 10);
      }
    });
  }

  $('figure.wp-block-table').each((_, fig) => {
    extractLabelValueRows($(fig));
  });

  if (!openDate || !closeDate || !registrar || !priceRange) {
    $('table').each((_, tbl) => {
      extractLabelValueRows($(tbl));
    });
  }

  if (!priceRange) {
    const priceMatch = data.match(/Price\s*[:\-–]\s*₹?[\d,]+\s*[–\-to]\s*₹?[\d,]+/i)
      || data.match(/price\s*range[:\s]*₹?([\d,\s]+–[\d,\s]+)/i)
      || data.match(/₹[\d,]+(?:\s*[–\-]\s*₹?[\d,]+)/);
    if (priceMatch) priceRange = priceMatch[0].replace(/Price[:\-–]\s*/i, '').trim();
  }
  if (!lotSize) {
    const lotMatch = data.match(/Lot\s*(Size)?\s*[:\-–]\s*(\d+)/i);
    if (lotMatch) lotSize = parseInt(lotMatch[2], 10);
  }
  if (!registrar) {
    const regMatch = data.match(/Registrar[^<]*<[^>]*>\s*([^<]+)/i);
    if (regMatch) registrar = regMatch[1].trim();
  }
  if (!registrar) {
    const bodyText = $('body').text();
    const rm = bodyText.match(/registrar\s*[:\-–]\s*([^\n]+)/i);
    if (rm) registrar = rm[1].trim();
  }

  priceRange = priceRange.replace(/\s+to\s+/g, ' – ');
  priceRange = priceRange.replace(/\s*-\s*/g, ' – ');

  console.log(`  [Scraper] Extracted: priceRange="${priceRange}" lotSize=${lotSize} open="${openDate}" close="${closeDate}" listing="${listingDate}" registrar="${registrar}"`);

  if (!openDate || !closeDate) {
    const dateMatch = data.match(/(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*(?:\d{4})?)\s*(?:–|-)\s*(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*(?:\d{4})?)/i);
    if (dateMatch) {
      if (!openDate) openDate = dateMatch[1].trim();
      if (!closeDate) closeDate = dateMatch[2].trim();
    }
  }

  if (!openDate || !closeDate) {
    const fullText = $('body').text();
    const openMatch = fullText.match(/opens?\s*(?:for\s*subscription)?\s*(?:on\s*)?(?:thursday|friday|monday|tuesday|wednesday|saturday|sunday)?\s*(?:\s*,\s*)?(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,]*\d{4}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)[a-z]*[\s,]*\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,]*\d{1,2},?\s*\d{4}|(?:January|February|March|April|May|June|July|August|September|October|November|December)[a-z]*[\s,]*\d{1,2},?\s*\d{4})/i);
    const closeMatch = fullText.match(/clos(?:e|es)\s*(?:on\s*)?(?:thursday|friday|monday|tuesday|wednesday|saturday|sunday)?\s*(?:\s*,\s*)?(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,]*\d{4}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)[a-z]*[\s,]*\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,]*\d{1,2},?\s*\d{4}|(?:January|February|March|April|May|June|July|August|September|October|November|December)[a-z]*[\s,]*\d{1,2},?\s*\d{4})/i);
    if (openMatch && !openDate) openDate = openMatch[1].trim().replace(/,$/, '');
    if (closeMatch && !closeDate) closeDate = closeMatch[1].trim().replace(/,$/, '');
  }

  function isDateLike(text) {
    return /^\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test(text);
  }

  function extractSubscriptionFromPage(html) {
    const result = [];
    if (!html) return result;
    const sub$ = cheerio.load(html);

    const heading = sub$('h2').filter((_, el) => {
      const t = sub$(el).text().toLowerCase();
      return t.includes('subscription') || t.includes('day wise') || t.includes('daywise');
    });

    let table = null;
    if (heading.length > 0) {
      table = heading.first().nextAll('figure.wp-block-table').first();
      if (table.length === 0) table = heading.first().nextAll('table').first();
    }

    if (!table || table.length === 0) {
      sub$('figure.wp-block-table').each((_, fig) => {
        const firstRow = sub$(fig).find('table tbody tr').first();
        const cols = firstRow.find('td, th');
        if (cols.length >= 3) {
          const headerText = cols.map((_, c) => sub$(c).text().trim().toLowerCase()).get();
          if (headerText[0] === 'category' || headerText.some(h => h.startsWith('day'))) {
            table = sub$(fig);
            return false;
          }
        }
      });
    }

    if (!table || table.length === 0) return result;

    const rows = table.find('table tbody tr');
    const headerCells = rows.first().find('td, th');
    const dayCols = [];
    headerCells.each((i, c) => {
      const t = sub$(c).text().trim().toLowerCase();
      if (i === 0) return;
      const m = t.match(/day\s*(\d+)/i);
      if (m) dayCols.push({ index: i, day: parseInt(m[1], 10) });
    });

    if (dayCols.length === 0) return result;

    const dataByDay = {};
    dayCols.forEach(d => { dataByDay[d.day] = { day: d.day, qib: '', hni: '', retail: '', total: '', scrapedAt: new Date() }; });

    rows.each((ri, row) => {
      if (ri === 0) return;
      const cols = sub$(row).find('td, th');
      const cat = sub$(cols[0]).text().trim().toLowerCase();

      dayCols.forEach(dc => {
        const val = cols[dc.index] ? sub$(cols[dc.index]).text().trim() : '';
        if (cat === 'qib' || cat === 'qibs') dataByDay[dc.day].qib = val;
        else if (cat === 'nii' || cat === 'hni') dataByDay[dc.day].hni = val;
        else if (cat === 'rii' || cat === 'retail' || cat === 'ri') dataByDay[dc.day].retail = val;
        else if (cat === 'total') dataByDay[dc.day].total = val;
      });
    });

    Object.values(dataByDay).forEach(d => result.push(d));
    return result;
  }

  function extractGMPTable($, context) {
    const result = [];
    const rows = context.find('table tbody tr');
    rows.each((_, row) => {
      const cols = $(row).find('td, th');
      if (cols.length < 4 || cols.length > 5) return;
      const date = $(cols[0]).text().trim();
      const gmp = $(cols[1]).text().trim();
      const trend = $(cols[2]).text().trim();
      const gain = $(cols[3]).text().trim();
      const lastUpdated = cols.length === 5 ? $(cols[4]).text().trim() : '';

      if (!date || date.toLowerCase() === 'date' || date.includes('Date')) return;
      if (!isDateLike(date)) return;

      result.push({
        date,
        gmp: gmp || '',
        trend: trend || '',
        gain: gain || '',
        lastUpdated: lastUpdated || '',
        scrapedAt: new Date()
      });
    });
    return result;
  }

  const gmpHistory = [];

  function debugTable(label, $, context) {
    const rows = context.find('table tbody tr');
    console.log(`  [Debug] ${label}: ${rows.length} rows total`);
    rows.each((i, row) => {
      const cols = $(row).find('td, th');
      const texts = [];
      cols.each((_, c) => texts.push($(c).text().trim()));
      console.log(`    Row ${i}: ${texts.join(' | ')}`);
    });
  }

  const heading = $('h2').filter((_, el) => {
    const t = $(el).text().toLowerCase();
    return t.includes('gmp') && t.includes('live');
  });

  if (heading.length > 0) {
    console.log(`  [Scraper] Found heading: "${heading.first().text().trim()}"`);
    const figure = heading.first().nextAll('figure.wp-block-table').first();
    if (figure.length > 0) {
      console.log(`  [Scraper] Found GMP table via heading`);
      gmpHistory.push(...extractGMPTable($, figure));
    } else {
      console.log(`  [Scraper] No figure.wp-block-table after heading, trying next table`);
      const nextTable = heading.first().nextAll('table').first();
      if (nextTable.length > 0) {
        gmpHistory.push(...extractGMPTable($, nextTable));
      }
    }
  } else {
    console.log(`  [Scraper] No "GMP" + "live" heading found, searching all tables`);
  }

  if (gmpHistory.length === 0) {
    let bestFigure = null;
    let bestCount = 0;
    const allFigures = $('figure.wp-block-table');
    console.log(`  [Scraper] Scanning ${allFigures.length} figure.wp-block-table elements`);
    allFigures.each((_, figure) => {
      const rows = $(figure).find('table tbody tr');
      const sampleCols = rows.first().find('td, th');
      const colCount = sampleCols.length;
      if (colCount < 4 || colCount > 5) return;
      const headerText = $(sampleCols[0]).text().trim().toLowerCase();
      if (headerText !== 'date') return;
      const entries = extractGMPTable($, $(figure));
      console.log(`  [Scraper]   Figure with header "date": ${entries.length} valid GMP entries`);
      if (entries.length > bestCount) {
        bestCount = entries.length;
        bestFigure = figure;
      }
    });
    if (bestFigure) {
      gmpHistory.push(...extractGMPTable($, $(bestFigure)));
      console.log(`  [Scraper] Picked figure with ${bestCount} GMP entries`);
    } else {
      const allTables = $('table');
      console.log(`  [Scraper] No figure match, trying ${allTables.length} plain tables`);
      allTables.each((_, table) => {
        const entries = extractGMPTable($, $(table));
        if (entries.length > bestCount) {
          bestCount = entries.length;
          bestFigure = table;
        }
      });
      if (bestFigure) {
        gmpHistory.push(...extractGMPTable($, $(bestFigure)));
        console.log(`  [Scraper] Picked plain table with ${bestCount} GMP entries`);
      }
    }
  }

  if (gmpHistory.length > 0) {
    const dates = gmpHistory.map(e => e.date);
    console.log(`  [Scraper] GMP dates range: ${dates[0]} → ${dates[dates.length - 1]}`);
  }

  let subscriptionHistory = [];
  const subUrl = `https://ipowatch.in/${ipo.slug}-ipo-subscription-status/`;
  try {
    console.log(`  [Scraper] Fetching subscription page: ${subUrl}`);
    const subData = await fetchWithRetry(subUrl);
    subscriptionHistory = extractSubscriptionFromPage(subData);
    if (subscriptionHistory.length > 0) {
      console.log(`  [Scraper] Subscription days: ${subscriptionHistory.map(s => `Day ${s.day}`).join(', ')}`);
    }

    if (!registrar) {
      const sub$ = cheerio.load(subData);
      sub$('tr').each((_, row) => {
        const cols = sub$(row).find('td, th');
        if (cols.length < 2) return;
        const label = sub$(cols[0]).text().trim().toLowerCase();
        const val = sub$(cols[1]).text().trim();
        if (!val) return;
        if (/registrar/.test(label) && !registrar) {
          registrar = val;
          const link = sub$(cols[1]).find('a');
          if (link.length > 0) {
            let href = link.attr('href');
            if (href) {
              if (!href.startsWith('http')) href = 'https:' + href;
              registrarUrl = href;
            }
          }
        }
      });
      if (!registrar) {
        const rm = subData.match(/registrar[^<]{0,200}?>\s*([^<]{3,60})/i);
        if (rm) registrar = rm[1].trim();
      }
    }
  } catch (err) {
    console.log(`  [Scraper] No subscription page for ${ipo.name}: ${err.message}`);
  }

  console.log(`[Scraper] ${ipo.name}: ${gmpHistory.length} GMP entries, ${subscriptionHistory.length} subscription entries`);
  return { ...ipo, priceRange, lotSize, openDate, closeDate, listingDate, registrar, registrarUrl, gmpHistory, subscriptionHistory };
}

async function upsertIPO(data) {
  const existing = await IPO.findOne({ slug: data.slug });

  if (existing) {
    const existingDates = new Set(existing.gmpHistory.map(e => e.date));

    for (const entry of data.gmpHistory) {
      if (existingDates.has(entry.date)) {
        await IPO.updateOne(
          { slug: data.slug, 'gmpHistory.date': entry.date },
          {
            $set: {
              'gmpHistory.$.gmp': entry.gmp,
              'gmpHistory.$.trend': entry.trend,
              'gmpHistory.$.gain': entry.gain,
              'gmpHistory.$.lastUpdated': entry.lastUpdated,
              'gmpHistory.$.scrapedAt': new Date()
            }
          }
        );
      } else {
        await IPO.updateOne(
          { slug: data.slug },
          { $push: { gmpHistory: entry } }
        );
      }
    }

    if (data.subscriptionHistory && data.subscriptionHistory.length > 0) {
      const existingSubDays = new Set(existing.subscriptionHistory.map(e => e.day));
      for (const entry of data.subscriptionHistory) {
        if (existingSubDays.has(entry.day)) {
          await IPO.updateOne(
            { slug: data.slug, 'subscriptionHistory.day': entry.day },
            {
              $set: {
                'subscriptionHistory.$.date': entry.date,
                'subscriptionHistory.$.qib': entry.qib,
                'subscriptionHistory.$.hni': entry.hni,
                'subscriptionHistory.$.retail': entry.retail,
                'subscriptionHistory.$.total': entry.total,
                'subscriptionHistory.$.scrapedAt': new Date()
              }
            }
          );
        } else {
          await IPO.updateOne(
            { slug: data.slug },
            { $push: { subscriptionHistory: entry } }
          );
        }
      }
    }

    await IPO.updateOne(
      { slug: data.slug },
      {
        $set: {
          name: data.name,
          gmpUrl: data.gmpUrl,
          category: data.category,
          priceRange: data.priceRange || existing.priceRange,
          lotSize: data.lotSize || existing.lotSize,
          openDate: data.openDate || existing.openDate,
          closeDate: data.closeDate || existing.closeDate,
          listingDate: data.listingDate || existing.listingDate || '',
          allotmentDate: data.allotmentDate || existing.allotmentDate || '',
          registrar: data.registrar || existing.registrar || '',
          registrarUrl: data.registrarUrl || existing.registrarUrl || '',
          about: data.about || existing.about || '',
          industry: data.industry || existing.industry || '',
          issueSize: data.issueSize || existing.issueSize || '',
          freshIssue: data.freshIssue || existing.freshIssue || '',
          ofs: data.ofs || existing.ofs || '',
          minInvestment: data.minInvestment || existing.minInvestment || '',
          faceValue: data.faceValue || existing.faceValue || '',
          listingAt: data.listingAt || existing.listingAt || '',
          leadManager: data.leadManager || existing.leadManager || '',
          reservationQib: data.reservationQib || existing.reservationQib || '',
          reservationRetail: data.reservationRetail || existing.reservationRetail || '',
          reservationNii: data.reservationNii || existing.reservationNii || '',
          marketCap: data.marketCap || existing.marketCap || '',
          peRatio: data.peRatio || existing.peRatio || '',
          lastScrapedAt: new Date()
        }
      }
    );
  } else {
    await IPO.create({
      ...data,
      lastScrapedAt: new Date()
    });
  }
}

async function scrapeRegistrarFromIpogyani() {
  console.log('[Ipogyani] Fetching registrar data...');
  try {
    const data = await fetchWithRetry('https://ipogyani.com/ipo-allotment-status');
    const $ = cheerio.load(data);
    const registrarMap = {};

    $('a[href^="/ipo/"]').each((_, el) => {
      const card = $(el).closest('[class*="rounded"], [class*="border"], [class*="p-"]').length ? $(el).closest('[class*="rounded"], [class*="border"], [class*="p-"]') : $(el).parent();
      const nameEl = card.find('h2, h3, .font-semibold, .text-lg').first();
      const name = nameEl.text().trim();
      if (!name) return;

      const text = card.text();
      const regMatch = text.match(/Registrar\s*(.*?)(?:\n|$)/i);
      const registrar = regMatch ? regMatch[1].trim() : '';

      let checkUrl = '';
      const link = card.find('a[href*="kfin"], a[href*="bigshare"], a[href*="linkintime"], a[href*="mufg"], a[href*="skylin"]').first();
      if (link.length > 0) {
        checkUrl = link.attr('href') || '';
      }

      if (registrar) registrarMap[name.toLowerCase()] = { registrar, checkUrl };
    });

    console.log(`[Ipogyani] Found ${Object.keys(registrarMap).length} registrar entries`);
    return registrarMap;
  } catch (err) {
    console.error(`[Ipogyani] Failed: ${err.message}`);
    return {};
  }
}

async function scrapeIpogyaniDetail(slug) {
  const url = `https://ipogyani.com/ipo/${slug}-ipo`;
  try {
    const data = await fetchWithRetry(url);
    const $ = cheerio.load(data);
    const body = $('body').text();

    // Build row map from HTML table
    const rowMap = {};
    $('table tr').each((_, row) => {
      const td = $(row).find('td');
      if (td.length >= 2) {
        const key = $(td[0]).text().trim().toLowerCase();
        const val = $(td[1]).text().trim();
        if (key && val) rowMap[key] = val;
      }
    });

    const about = (() => {
      const h = $('h3:contains("About the Company")');
      if (!h.length) return '';
      let text = '';
      let el = h.next();
      while (el.length && !el.is('h3') && !el.is('h2')) {
        if (el.is('p')) text += el.text() + ' ';
        el = el.next();
      }
      return text.trim().substring(0, 2000);
    })();

    const industry = rowMap['industry'] || '';
    const issueSize = rowMap['issue size'] || '';
    const freshIssue = rowMap['fresh issue'] || '';
    const ofs = rowMap['ofs'] || '';
    const minInvestment = rowMap['min investment (retail)'] || '';
    const faceValue = rowMap['face value'] || '';
    const listingAt = (rowMap['listing exchange'] || '').includes('Mainboard') ? 'Mainboard' : (rowMap['listing exchange'] || '');
    const leadManager = rowMap['lead manager'] || '';
    const registrarFromDetail = rowMap['registrar'] || '';
    const marketCap = rowMap['market cap (upper)'] || '';
    const peRatio = rowMap['p/e (upper band)'] || '';
    const allotmentDate = rowMap['allotment date'] || '';

    // Reservation via regex on body text (often not in same table)
    const qibM = body.match(/QIB[^0-9]*?(\d+)%/i);
    const retailM = body.match(/Retail[^0-9]*?(\d+)%/i);
    const niiM = body.match(/NII[^0-9]*?(\d+)%/i);
    const reservationQib = qibM ? qibM[1] + '%' : '';
    const reservationRetail = retailM ? retailM[1] + '%' : '';
    const reservationNii = niiM ? niiM[1] + '%' : '';

    return {
      about,
      industry,
      issueSize,
      freshIssue,
      ofs,
      minInvestment,
      faceValue,
      listingAt,
      leadManager,
      registrar: registrarFromDetail,
      allotmentDate,
      reservationQib,
      reservationRetail,
      reservationNii,
      marketCap,
      peRatio
    };
  } catch (err) {
    console.log(`  [Ipogyani] No detail page for ${slug}: ${err.message}`);
    return {};
  }
}

async function scrapeAllIPOs() {
  console.log('[Scraper] Starting full scrape cycle');
  try {
    const ipos = await fetchIPOList();
    let successCount = 0;

    const registrarMap = await scrapeRegistrarFromIpogyani();

    for (let i = 0; i < ipos.length; i++) {
      try {
        if (i > 0) await sleep(1500 + Math.random() * 500);
        const detail = await scrapeIPODetail(ipos[i]);

        const nameKey = detail.name.toLowerCase();
        if (registrarMap[nameKey] && !detail.registrar) {
          detail.registrar = registrarMap[nameKey].registrar;
          detail.registrarUrl = registrarMap[nameKey].checkUrl || detail.registrarUrl;
          console.log(`  [Ipogyani] ✓ Registrar for ${detail.name}: ${detail.registrar}`);
        }

        const ipogyaniDetail = await scrapeIpogyaniDetail(ipos[i].slug);
        if (ipogyaniDetail.about) detail.about = ipogyaniDetail.about;
        if (ipogyaniDetail.industry) detail.industry = ipogyaniDetail.industry;
        if (ipogyaniDetail.issueSize) detail.issueSize = ipogyaniDetail.issueSize;
        if (ipogyaniDetail.freshIssue) detail.freshIssue = ipogyaniDetail.freshIssue;
        if (ipogyaniDetail.ofs) detail.ofs = ipogyaniDetail.ofs;
        if (ipogyaniDetail.minInvestment) detail.minInvestment = ipogyaniDetail.minInvestment;
        if (ipogyaniDetail.faceValue) detail.faceValue = ipogyaniDetail.faceValue;
        if (ipogyaniDetail.listingAt) detail.listingAt = ipogyaniDetail.listingAt;
        if (ipogyaniDetail.leadManager) detail.leadManager = ipogyaniDetail.leadManager;
        if (ipogyaniDetail.allotmentDate) detail.allotmentDate = ipogyaniDetail.allotmentDate;
        if (ipogyaniDetail.reservationQib) detail.reservationQib = ipogyaniDetail.reservationQib;
        if (ipogyaniDetail.reservationRetail) detail.reservationRetail = ipogyaniDetail.reservationRetail;
        if (ipogyaniDetail.reservationNii) detail.reservationNii = ipogyaniDetail.reservationNii;
        if (ipogyaniDetail.marketCap) detail.marketCap = ipogyaniDetail.marketCap;
        if (ipogyaniDetail.peRatio) detail.peRatio = ipogyaniDetail.peRatio;
        if (ipogyaniDetail.registrar && !detail.registrar) {
          detail.registrar = ipogyaniDetail.registrar;
        }

        if (ipogyaniDetail.about || ipogyaniDetail.issueSize) {
          console.log(`  [Ipogyani] ✓ Detail for ${detail.name}`);
        }

        await upsertIPO(detail);
        successCount++;
        console.log(`[Scraper] ✓ Saved ${detail.name}`);
      } catch (err) {
        console.error(`[Scraper] ✗ Failed for ${ipos[i].name}: ${err.message}`);
      }
    }

    console.log(`[Scraper] Cycle complete. ${successCount}/${ipos.length} IPOs updated`);
    return { total: ipos.length, success: successCount };
  } catch (err) {
    console.error('[Scraper] Fatal error:', err.message);
    throw err;
  }
}

module.exports = { scrapeAllIPOs };
