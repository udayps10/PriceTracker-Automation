# PriceTracker

**Find the Best Price, Across the Web.**

PriceTracker is a full-stack price comparison tool. Paste any product link (or search query) and it fetches live offers from multiple retailers — Amazon, Flipkart, Myntra and more — then shows you the cheapest one in seconds.

![Python](https://img.shields.io/badge/Python-3.12-blue?style=flat-square&logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green?style=flat-square&logo=fastapi)
![n8n](https://img.shields.io/badge/n8n-automation-orange?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-lightgrey?style=flat-square)

---

## 📸 Features

- **Hero search** — paste a product URL or type a search query and hit *Compare Prices*
- **Smart URL → query conversion** — full product URLs (e.g. Reliance Digital, Amazon, Flipkart) are automatically converted into clean search terms before querying
- **Live results** — offers are fetched in real time through an n8n automation workflow
- **Best price highlighting** — the cheapest offer is flagged with a green *Best Price* badge
- **Product images, prices and deep links** — each result card shows the store, image, price and a *View Deal* button that opens the original listing
- **Track Price** — per-result button ready for future price-tracking integration
- **Modern landing page** — responsive, animated hero section with accurate store logos (Amazon, Flipkart, Myntra), built with plain HTML/CSS/JS (no build step)
- **Health endpoint** — `GET /health` for uptime monitoring

---

## 🏗️ Architecture

```
Browser (static frontend)
        │  POST /products  { "query": "..." }
        ▼
FastAPI backend (main.py, port 8000)
        │  forwards query
        ▼
n8n workflow (webhook)
        │  scrapes / searches retailers
        ▼
JSON offers  ──────────────►  rendered as result cards in the UI
```

The backend is intentionally thin: it validates the request and proxies it to an **n8n webhook**, which does the actual scraping/price lookup. This keeps all retailer-specific logic in n8n, where it can be edited without touching Python code.

---

## 📁 Project Structure

```
price tracker/
├── main.py                 # FastAPI app: routes + static file serving
├── .env                    # N8N_WEBHOOK_URL (not committed)
├── requirements.txt        # Python dependencies
└── static/
    ├── index.html          # Landing page + results section
    ├── style.css           # All styling (hero, cards, responsive)
    └── app.js              # Search logic, URL parsing, API calls, rendering
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.10+**
- An **n8n** instance with the compare workflow published (or any endpoint that accepts `POST { "query": string }` and returns offers)

### 1. Clone the repo

```bash
git clone https://github.com/udayps10/PriceTracker-Automation.git
cd PriceTracker-Automation
```

### 2. Install dependencies

```bash
pip install fastapi uvicorn python-dotenv requests
```

Or with a virtual environment:

```bash
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
```

### 3. Configure environment

Create a `.env` file in the project root:

```env
N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/compare
```

> ⚠️ Use the **production** `/webhook/<name>` URL for regular traffic. The `/webhook-test/<name>` URL only works while you're manually testing a workflow inside the n8n editor.

### 4. Run the server

```bash
uvicorn main:app --reload
```

### 5. Open the app

Visit **http://localhost:8000** 🎉

---

## 📡 API Reference

### `GET /`

Serves the landing page (`static/index.html`).

### `GET /health`

```json
{ "status": "ok" }
```

### `POST /products`

Compares prices for a query.

**Request**

```http
POST /products
Content-Type: application/json

{ "query": "apple iphone 16 128 gb white" }
```

| Field   | Type   | Required | Description                                  |
|---------|--------|----------|----------------------------------------------|
| `query` | string | ✅       | Search term, or any product URL (auto-converted client-side) |

**Response** (200 OK)

```json
{
  "rawCount": 40,
  "cheapest": {
    "retailer": "addmecart",
    "title": "boAt Rockerz 421 Wireless Headphones",
    "price": 1099,
    "shipping": "Free delivery",
    "deliveryDays": null,
    "total": 1099,
    "url": "https://...",
    "image": "https://..."
  },
  "fastest": null,
  "offers": [
    {
      "retailer": "addmecart",
      "title": "boAt Rockerz 421 Wireless Headphones",
      "price": 1099,
      "shipping": "Free delivery",
      "deliveryDays": null,
      "total": 1099,
      "url": "https://...",
      "image": "https://..."
    }
  ]
}
```

| Field       | Type        | Description                                     |
|-------------|-------------|-------------------------------------------------|
| `rawCount`  | int         | Total number of raw results found               |
| `cheapest`  | object\|null| Offer with the lowest `total`                   |
| `fastest`   | object\|null| Offer with the shortest `deliveryDays`          |
| `offers`    | array       | All offers, each with `retailer`, `title`, `price`, `shipping`, `total`, `url`, `image` |

**Example with cURL**

```bash
curl -X POST http://localhost:8000/products \
  -H "Content-Type: application/json" \
  -d "{\"query\":\"headphones\"}"
```

**Example with Python**

```python
import requests

r = requests.post(
    "http://localhost:8000/products",
    json={"query": "https://www.reliancedigital.in/product/apple-iphone-16-128-gb-white-m0xrsw-8590290"},
)
for offer in r.json()["offers"]:
    print(offer["retailer"], offer["price"])
```

---

## ⚙️ How it works

1. **User submits** a URL or query in the search box.
2. **`app.js` cleans it** — `extractQueryFromUrl()` detects `http(s)://` links, pulls search params (`?q=`, `?query=`, `?search=`, …) or builds a readable term from the URL path (strips domain, slugs and trailing IDs):
   ```
   .../product/apple-iphone-16-128-gb-white-m0xrsw-8590290
   → "apple iphone 16 128 gb white"
   ```
3. **FastAPI** receives `POST /products` and forwards the query to the n8n webhook.
4. **n8n** runs the comparison workflow and returns structured offers.
5. **The frontend** picks out the lowest price, marks it *Best Price*, and renders a card per offer with store logo, image, price and a *View Deal* link.

---

## 🎨 Frontend Notes

- **No frameworks, no build step** — plain HTML + CSS + JS, served directly by FastAPI.
- **Branding** — inline SVG logos for Amazon, Flipkart and Myntra (no external logo assets).
- **Hero visual** — pure CSS composition: rotated white card, navy backdrop, blue accent marks, SVG headphones.
- **Cache busting** — asset URLs are versioned (`style.css?v=5`, `app.js?v=6`) so hard-refreshes aren't needed after every deploy during development.
- **Responsive** — breakpoints at 1024px, 768px and 480px; mobile menu included.
- **Result grid** — auto-fills columns (`repeat(auto-fill, minmax(320px, 1fr))`).

---

## 🔧 Configuration

| Variable            | Where  | Description                          |
|---------------------|--------|--------------------------------------|
| `N8N_WEBHOOK_URL`   | `.env` | Full URL of the n8n compare webhook  |

---

## 🐛 Troubleshooting

| Symptom | Fix |
|---|---|
| `No Results Found` for every search | Check `.env` — `N8N_WEBHOOK_URL` must point to the **production** `/webhook/...` path, and the n8n workflow must be **Active** |
| `Error Loading Prices` in the UI | Open the browser console (F12) — the response is logged as `[PriceTravker] API response`. Verify the n8n URL is reachable |
| Old CSS/JS after editing | Hard refresh with `Ctrl + Shift + R`, or bump the `?v=` query in `index.html` |
| `ModuleNotFoundError: dotenv` | Run `pip install python-dotenv` (the import is `from dotenv import load_dotenv`) |
| Port already in use | `uvicorn main:app --port 8001`, or stop the other process |
| `Address already in use` on 8000 | `netstat -ano | findstr :8000` then `taskkill /PID <pid> /F` |

---

## 🗺️ Roadmap

- [ ] Price history tracking with a database (SQLite/Postgres)
- [ ] Email / push alerts when a tracked price drops
- [ ] User accounts and saved comparisons
- [ ] Direct retailer links instead of search-result URLs
- [ ] Deploy (Docker + Railway/Render)

---

## 📄 License

MIT — do whatever you want, attribution appreciated.

---

Built with ❤️ by [Udaypratap Singh](https://github.com/udayps10)
