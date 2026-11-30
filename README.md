# Layali Abayas API (Express + MongoDB)

## Setup
1. Create a free MongoDB Atlas cluster. Under Network Access, allow `0.0.0.0/0` (Vercel uses changing IPs).
2. `cp .env.example .env` and fill in `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`.
3. `npm install`
4. `npm run seed` (12 abayas, 2 coupons, 1 admin user)
5. `npm run dev` then open http://localhost:5000/api/health

## Deploy on Vercel
1. Import the repo, set **Root Directory** to `server`.
2. Add the env vars from `.env.example` (do not add `ADMIN_*` unless you will seed from Vercel).
3. Deploy. Test `https://YOUR-API.vercel.app/api/health`.
4. Put that URL in the frontend as `VITE_API_URL` and add the frontend URL to `CORS_ORIGIN`.

Run `npm run seed` from your own computer (with the production `MONGO_URI` in `.env`) once.

## Endpoints (all under /api)
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | /auth/register, /auth/login | public | returns `{ token, user }` |
| GET/PUT | /auth/me | user | profile, phone, addresses |
| PUT | /auth/password | user | change password |
| GET | /products | public | `q, category, color, minPrice, maxPrice, tag, sort(featured/newest/low/high/rating), page, limit` |
| GET | /products/:id | public | also returns `related` |
| GET/POST | /products/:id/reviews | public / user | one review per user, rating auto-updates |
| GET | /wishlist | user | |
| POST | /wishlist/:productId | user | toggles save |
| POST | /coupons/validate | public | `{ code, subtotal }` |
| POST | /orders | user | prices, stock and coupon checked on the server |
| GET | /orders/mine, /orders/:id | user | |
| PUT | /orders/:id/cancel | user | only while Processing or Confirmed; restocks |
| GET | /admin/stats | admin | revenue, orders by status, 7-day trend, top products, low stock |
| GET | /admin/users, /admin/orders | admin | |
| PUT | /admin/orders/:id | admin | status, paymentStatus, trackingNumber |
| POST/PUT/DELETE | /admin/products(/:id) | admin | |
| GET/POST/PUT/DELETE | /admin/coupons(/:id) | admin | |

Send the token as `Authorization: Bearer <token>`.

Order body:
```json
{ "items": [{ "productId": "…", "color": "Midnight", "size": "56", "qty": 1 }],
  "shipping": { "name": "…", "email": "…", "phone": "03001234567", "address": "…", "city": "Karachi" },
  "paymentMethod": "cod", "couponCode": "WELCOME10" }
```

## Notes
- Product images are URLs (`images: []`). Vercel has no writable disk, so upload to Cloudinary or UploadThing and save the URL.
- Card, Easypaisa and JazzCash orders are saved as `unpaid`. Add your gateway (Safepay, PayFast) in `controllers/orders.js` where the comment is.
- Admin accounts can only be created through the seed script, never through `/auth/register`.
