# Califnco AquaPure — Round 1 Technical Assignment

Complete zero-cost E-Commerce Water Purifier **Android Mobile App** (React Native / Expo), **Live Admin Panel** (Next.js on Vercel), **Firebase Firestore** real-time backend, and **Daily AI Automation** (n8n + Gemini + Hugging Face + Meta Graph API + WAHA WhatsApp Status).

## Repository Structure

- `apps/mobile/` — Android App (Expo / React Native + TypeScript)
  - **Customer & Dealer Roles**: Live Firestore `users/{uid}` listener unlocks Dealer wholesale pricing & MOQ bulk ordering the instant Admin approves!
  - **55-Item Catalog**: Purifiers (12), Dispensers (10), Pumps (10), Filters (12), Spares (11).
  - **Free Integrations**: Firebase Auth + Firestore, Expo/FCM Push Alerts, OpenStreetMap + Leaflet + Nominatim Address Picker, Razorpay Test Mode (`rzp_test_`), EmailJS, TextBee SMS.
  - **Bonus Polish (+5 pts)**: Dark Mode toggle, animated product cards, Image Lightbox / Zoom (1x/2x/3x), Referral Code system (`₹250` credit/discount).
- `apps/admin/` — Admin Panel (Next.js 14 + Tailwind CSS, ready for Vercel)
  - Real-time `onSnapshot` sync for **Orders**, **Dealer Approvals**, **Service Desk**, and **Catalog** (includes **1-Click "Seed 55 Products to Firestore"** button).
- `automation/` — Daily AI Instagram & WhatsApp Status Poster
  - `n8n-daily-product-poster.json` — Importable n8n workflow (Schedule Trigger -> Google Sheets -> Gemini Caption+Hashtags -> Hugging Face FLUX.1-schnell Image -> ImgBB -> Meta Graph API -> **WAHA WhatsApp Status Bonus**).
  - `docker-compose.yml` — Local n8n + WAHA stack.
  - `daily-poster.mjs` + `.github/workflows/daily-post.yml` — Zero-cost GitHub Actions alternative if Docker is unavailable.
- `scripts/` — `seed-products.mjs` & `firestore.rules`.

---

## Quick Setup Guide (₹0 Free Tier)

### 1. Firebase (Spark Free Plan)
1. Create a project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication** -> **Email/Password**.
3. Create **Firestore Database** (Test mode or paste `scripts/firestore.rules`).
4. Add a **Web App** in Project Settings and copy the config keys.

### 2. Deploy Admin Panel on Vercel (`apps/admin`)
1. Copy `apps/admin/.env.example` to `apps/admin/.env.local` and fill in your `NEXT_PUBLIC_FIREBASE_*` keys (plus optional EmailJS/TextBee keys).
2. Run locally:
   ```bash
   npm --prefix apps/admin install
   npm --prefix apps/admin run dev
   ```
3. Deploy to **Vercel**:
   - Import this repo, set **Root Directory** to `apps/admin`, add the `NEXT_PUBLIC_*` environment variables, and deploy.
4. Open the **Catalog** tab in the Admin Panel and click **"Seed 55 Products to Firestore"**.

### 3. Run Android Mobile App (`apps/mobile`)
1. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and fill in `EXPO_PUBLIC_FIREBASE_*`, `EXPO_PUBLIC_RAZORPAY_KEY_ID` (`rzp_test_...`), EmailJS, and TextBee keys.
2. Install & start Expo:
   ```bash
   npm --prefix apps/mobile install
   npm --prefix apps/mobile start
   ```
3. Scan the QR code using **Expo Go** on your Android phone (or build an APK with `npx eas build -p android --profile preview`).

### 4. AI Automation (n8n + WAHA)
1. Start n8n & WAHA locally with Docker:
   ```bash
   docker compose -f automation/docker-compose.yml up -d
   ```
2. Open n8n at `http://localhost:5678`, import `automation/n8n-daily-product-poster.json`, and set your `GEMINI_API_KEY`, `HF_API_TOKEN`, `IMGBB_API_KEY`, `IG_USER_ID`, `META_ACCESS_TOKEN`, and Google Sheet ID.
3. For WhatsApp Status (+10 bonus), scan the QR in WAHA (`http://localhost:3001`) using a secondary WhatsApp number.

---

## Mandatory Screen Recording Checklist (~2:40 – 3:00)

Arrange **Android Phone (mirrored/recorded)** + **Vercel Admin Panel** + **Firebase Firestore Console** side by side:
1. **Overview (~5s)**: Show Phone, Admin Panel, and Firestore side by side.
2. **Customer Login + Catalog + UI**: Log in, scroll 55+ products, open a product, demonstrate **Image Lightbox Zoom** and **Dark Mode**.
3. **Cart + OpenStreetMap + Razorpay**: Add to cart, pick delivery pin on OpenStreetMap, pay with Razorpay Test Card (`4111 1111 1111 1111`).
4. **Live 3-Way Sync (NO cuts/speed-up)**: Show the new order appearing **automatically without refresh** in the Vercel Admin Panel and the exact same Order ID in Firestore.
5. **Notifications**: Show the Push / Email / SMS alert that arrived.
6. **Dealer Flow**: Register/login as Dealer, **Approve** in Admin Panel, show wholesale prices & bulk order unlocked live on the phone.
7. **AI Automation**: Show n8n Schedule Trigger + past run + generated Instagram post (AI image + caption/hashtags) + WAHA WhatsApp Status.
