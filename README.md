# Prospector — AI Lead Generation & Outreach Automation

Find local business leads and reach out automatically. **Prospector scrapes business prospects from Google Maps and uses Claude to write a personalized WhatsApp message for each one** — turning hours of manual prospecting into minutes.

## What it does
1. **Search** by industry + area → **Playwright** scrapes matching businesses from Google Maps (name, industry, address, Google rating).
2. **Personalize** → for each prospect, **Claude** writes a short, tailored WhatsApp sales message (no spam, specific to that business).
3. **Manage & export** → review the prospect list and export it to **Excel**.

## AI & automation
- **Scraping:** Playwright (headless Google Maps).
- **Message generation:** Claude (`claude-haiku`) via the official Anthropic SDK — one personalized message per prospect.
- **Output:** WhatsApp-ready copy + Excel export.

## Tech stack
`Node.js` · `Express` · `Playwright` · `Anthropic SDK (Claude)` · `better-sqlite3` · `ExcelJS` · `Vue 3` (frontend)

## Project structure
```
backend/
  routes/      → busqueda.js (search/scrape), prospectos.js (manage)
  services/    → scraper.js (Playwright), claude.js (AI messages)
frontend/      → Vue 3 UI
```

## Setup
```bash
# backend
cd backend && npm install && npx playwright install
# create .env with: ANTHROPIC_API_KEY=...   PORT=...
npm start

# frontend
cd frontend && npm install && npm run dev
```

> Built by [copidiaz17](https://github.com/copidiaz17) — AI automation & full-stack developer.
