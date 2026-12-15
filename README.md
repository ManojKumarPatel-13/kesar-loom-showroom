# Kesar & Loom: Digital Showroom and WhatsApp Catalog

Vanilla HTML/CSS/JS frontend, Express API, Mongoose 9 and MongoDB. CommonJS throughout.

## Rebrand
Edit `public/js/config.js` only (shop name, tagline, address, hours, WhatsApp number, colours, categories). Product data comes from MongoDB; edit `scripts/seed.js` for your own stock.

## Run locally
```bash
npm install
cp .env.example .env        # then set MONGODB_URI
npm run seed                # idempotent, upserts on product code
npm run dev                 # http://localhost:3000
```

## API
| Method | Route | Notes |
|---|---|---|
| GET | `/api/health` | `{ ok: true }` |
| GET | `/api/products` | `?category=`, `?search=` (title, code, fabric), `?inStock=true` |
| GET | `/api/products/:id` | Mongo `_id` or product `code`; 400 on bad format, 404 if missing |
| POST | `/api/inquiries` | Validates, sanitizes, returns `201 { ok, reference }` |

## Deploy to Vercel
```bash
npm i -g vercel
vercel login
vercel env add MONGODB_URI production   # paste your Atlas URI
vercel --prod
```
Vercel serves `public/` from its CDN and runs `server.js` (which exports `app`) as the API function. In MongoDB Atlas, allow network access from `0.0.0.0/0` (Vercel uses dynamic IPs). Run `npm run seed` once from your machine against the same URI.

## Notes
- Product images use Unsplash URLs. If one fails to load, the UI shows a neutral placeholder; replace `imageUrl` values with your own photos in `scripts/seed.js` and re-run the seed.
- Inquiry `status` (`New`, `Contacted`, `Closed`) is ready for the JWT admin dashboard to manage.
