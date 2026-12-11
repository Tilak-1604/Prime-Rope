# Prime Rope — Business Management System

A production-oriented MERN business data management application for **Prime Rope** to record, filter, analyze, and export Purchase, Expense, Sales, and single-Labour (Upad) records.

---

## Key Features

- **Single-Owner Authentication:** Username/password login (`POST /api/auth/login`) with HMAC-SHA256 signed tokens.
- **Home (`/`) & Dashboard (`/dashboard`):** Dedicated Home quick-entry screen (Add Purchase, Add Expense, Add Upad, Add Sale) plus full Dashboard analytics (`Estimated Business Surplus = Sales − Purchase − Expense − Labour Cost`), Recharts trends, and expense distribution.
- **Multi-Item Purchase & Sales:** Single party per transaction with multiple item rows (`Item Name`, `Weight`, `Rate`, `Labour Rate`), live calculation previews, autocomplete (English & ગુજરાતી), duplicate warnings, and Excel export.
- **Expense & Labour Management:** Independent Expense tracking with breakdown, and single-Labour ledger derived directly from Sales (`labourAmount`) + Upad withdrawals (`Withdrawal`) with over-balance advance warnings.
- **Reports & Backup:** 10 report types, printable layouts, 7-sheet Overall Business Excel Workbook (with formula-injection protection), and JSON backup/validation.

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```

2. **Configure `server/.env`:**
   ```bash
   cp server/.env.example server/.env
   ```
   Update `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `AUTH_SECRET`, and `MONGODB_URI` as needed.

3. **Start backend (`:5000`) & frontend (`:5173`):**
   ```bash
   npm run dev
   ```

---

## Production Deployment

### Option A: Single-Server Deployment (Node.js + Express serving React `client/dist`)

1. **Build Command:**
   ```bash
   npm run deploy:build
   ```
2. **Start Command:**
   ```bash
   npm start
   ```
3. **Required Environment Variables:**
   ```env
   NODE_ENV=production
   PORT=5000
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/prime_rope
   TZ=Asia/Kolkata
   SERVE_CLIENT=true
   CORS_ORIGIN=https://your-domain.com
   ADMIN_USERNAME=your_username
   ADMIN_PASSWORD=your_strong_password
   AUTH_SECRET=a_long_random_secret_at_least_16_chars
   ENABLE_BACKUP_RESTORE=false
   ```

### Option B: Split Deployment (Static Host + API Server)

- Deploy `client/dist` (`npm run build`) to Vercel / Netlify / Cloudflare Pages with `VITE_API_BASE_URL=https://api.your-domain.com/api`.
- Deploy `server/` with `SERVE_CLIENT=false` and `CORS_ORIGIN=https://your-frontend-domain.com`.

---

## Verification Scripts

| Command | Description |
| --- | --- |
| `npm run lint` | Runs ESLint across `server` and `client` |
| `npm run build` | Builds the frontend production bundle (`client/dist`) |
