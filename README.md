# FitKart

React + Vite storefront with JWT authentication and a FitMatch size recommender.

## Run locally

1. Set up and start the API using the backend README. Set `FRONTEND_URL=http://localhost:5173` in the backend environment.
2. Copy `.env.example` to `.env` in this directory and set `VITE_API_URL` to the API base URL, including `/api/v1`.
3. Run `npm ci` and `npm run dev`. Open `http://localhost:5173`. Use `localhost` for both services so the browser can send the refresh cookie.

If signup or login cannot reach the API, open `http://localhost:5000/api/v1/health` to check that the backend is running. If health works but auth requests fail, check that `FRONTEND_URL` matches the exact URL Vite opened, including its port. Restart Vite after changing `VITE_API_URL`.

## Accounts

Create an account at `/sign-up`, or sign in to an existing backend account at `/sign-in`. Access tokens live in memory. The API's HttpOnly refresh cookie restores the session after reload. The account page shows your API profile, saved addresses, and recent orders. The admin screen requires a backend account with the admin role. See the backend README for admin seeding.

In production, serve the client and API over HTTPS on the same site (for example, `shop.example.com` and `api.example.com`) and set `FRONTEND_URL` to the actual client origin.

## Demo features

The storefront catalog, checkout, and admin product and order views use demo data. Cart and wishlist persist in browser storage. The demo discount code is `FIT10`.
