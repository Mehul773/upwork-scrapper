# Upwork Job → JSON

A tiny Chrome extension that copies any Upwork job — a full job page **or** a job in the search-results list — as clean JSON, ready to paste into ChatGPT, Claude, or any agent.

It reads only the page you are already looking at while logged in. It makes **no extra requests** to Upwork, so it does not trigger Upwork's bot protection (a normal scraper hitting the URL gets a `403` Cloudflare challenge — this never does, because *you* loaded the page like any human). Nothing leaves your browser.

## What you get

Click the button and your clipboard holds something like:

```json
{
  "source": "upwork",
  "pageType": "job-detail",
  "url": "https://www.upwork.com/jobs/~021234...",
  "scrapedAt": "2026-06-29T13:40:00.000Z",
  "structured": {
    "title": "Fire Department Website Development",
    "budget": "$15.00 - $30.00",
    "experienceLevel": "Intermediate",
    "skills": ["Web Development", "Data Entry", "PHP"],
    "clientCountry": "United States",
    "clientStats": ["$3.8K total spent", "40% hire rate", "..."],
    "proposals": "50+"
  },
  "fullText": "Fire Department Website Development\nWe are seeking..."
}
```

- **`structured`** — best-effort parsed fields (great for agents/pipelines).
- **`fullText`** — the whole job as text. Always works, even if Upwork redesigns its page. Feed this to any AI as-is.

## Install (unpacked, takes 30 seconds)

1. Open `chrome://extensions`
2. Turn on **Developer mode** (top-right toggle)
3. Click **Load unpacked** → select this folder (`upwork-job-json`)
4. Open any Upwork job or the job-search list — you'll see the green **📋 Copy job as JSON** button (bottom-right on a job page; a small **JSON** button on each search-result card)

## If a `structured` field comes back empty

Upwork uses scrambled CSS class names, so the structured fields are anchored on Upwork's `data-test="..."` attributes. If Upwork renames one, that single field goes `null` — but **`fullText` still captures everything**, so the output stays usable. Fixing a field is a one-line edit in [`src/extract.js`](src/extract.js): add the new selector to that field's candidate list.

## Privacy

No backend, no analytics, no network calls. The only permission is access to `upwork.com` pages so the button can appear. Your job data goes to your clipboard and nowhere else.
