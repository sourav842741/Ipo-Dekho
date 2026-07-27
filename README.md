# IPO GMP Watcher

Track IPO Grey Market Premium (GMP) by scraping data from ipowatch.in.

## Tech Stack

- **Backend:** Node.js, Express, MongoDB (Mongoose), Cheerio, node-cron
- **Frontend:** React, Vite, Tailwind CSS, Recharts

## Setup

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env — set MONGODB_URI and PORT
npm install
npm run dev
```

### Frontend

```bash
cd frontend
cp .env.example .env
# Edit .env — set VITE_API_URL (or leave default for proxy)
npm install
npm run dev
```

The Vite dev server proxies `/api` requests to the backend, so in development the frontend at `http://localhost:3000` can reach the backend at `http://localhost:5000`.

## How It Works

1. On startup, the backend scrapes `ipowatch.in` for the current IPO list
2. Each IPO's individual GMP page is scraped for price history
3. Data is stored in MongoDB with duplicate detection by date
4. A cron job re-scrapes every 2 hours (`0 */2 * * *`)
5. The React frontend displays IPOs with category tabs, search, and trend charts

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /api/ipos` | All IPOs (latest GMP only) |
| `GET /api/ipos?category=mainboard` | Filter by category |
| `GET /api/ipos/:slug` | Single IPO with full history |
| `GET /api/ipos/:slug/history` | GMP history array only |
| `GET /api/health` | Health check |

## Project Structure

```
ipo-watcher/
├── backend/
│   ├── controllers/ipoController.js
│   ├── cron/scheduler.js
│   ├── models/IPO.js
│   ├── routes/ipoRoutes.js
│   ├── scrapers/ipoScraper.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── IPOCard.jsx
│   │   │   ├── IPODetail.jsx
│   │   │   ├── IPOList.jsx
│   │   │   └── Navbar.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── .gitignore
└── README.md
```
