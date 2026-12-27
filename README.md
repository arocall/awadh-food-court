# Royal Pavilion — Multi-Stall Directory & Menu Platform

A responsive, royal-themed full-stack web application built for **Render**, **MongoDB**, and **Cloudinary (free tier)** featuring:

- **Public Home Page (`/`)**: Displays all active stalls with photos, Stall IDs, top-seller previews, search, and a **small Login button** in the header.
- **Public Stall Menu Page (`/stalls/:slug`)**: Showcases each stall's **Best & Top Selling** items prominently at the top, followed by the complete filterable menu (category tabs, Veg/Non-Veg filter, search).
- **Secure Admin Dashboard (`/admin`)**:
  - Add, edit, hide/show, or permanently remove stalls (with cascade deletion of owner account, menu items, and Cloudinary images).
  - Upload stall photos to Cloudinary free tier.
  - Create unique **Stall ID**, **Username**, **Email**, and **Password** for each stall owner (with built-in strong password generator & one-click copy).
  - Reset any stall owner's password and change the Admin password.
- **Stall Owner Dashboard (`/dashboard`)**:
  - Strictly isolated to the signed-in owner's own stall (enforced server-side on every request).
  - Edit their stall **name**, **tagline**, **location**, **description**, and **photo** (immediately reflects on the Home Page).
  - Add, edit, and delete menu items (with optional Cloudinary dish photos, prices, categories, Veg/Non-Veg badge, **Best / Top Seller** toggle, and **Available / Sold Out** toggle).
- **Security**:
  - All Admin and Stall Owner passwords are hashed with `bcryptjs` (12 rounds) in MongoDB.
  - Sessions use `httpOnly`, `SameSite=Lax`, `Secure` (in production) JWT cookies.
  - Rate limiting on `/api/auth/login`, `helmet` security headers, Zod input validation, and strict MIME/size limits (5 MB) on uploads.

---

## 1. Customizing the Theme from Your Visiting Card

All colors, fonts, and brand details are centralized in two files so you can match your visiting card in seconds:

- **Colors**: `client/src/index.css` (`:root` variables: `--royal-primary`, `--royal-primary-deep`, `--royal-gold`, `--royal-bg`, etc.)
- **Brand Name, Contact Info & Currency**: `client/src/config/brand.js`

---

## 2. External Free-Tier Accounts Needed

1. **MongoDB Atlas (Free M0 Cluster)** — https://www.mongodb.com/cloud/atlas
   - Create a cluster → create a database user (save username/password).
   - Under **Network Access**, allow access from Render (`0.0.0.0/0` for Render's dynamic IPs).
   - Copy your connection string (`mongodb+srv://...`) as `MONGO_URI`.

2. **Cloudinary (Free Tier)** — https://cloudinary.com
   - Sign up → open your **Dashboard / Console**.
   - Copy `Cloud Name`, `API Key`, and `API Secret`.
   - Images are automatically optimized (`quality: auto:good`, `fetch_format: auto`) and resized to save free-tier storage & bandwidth.

---

## 3. Running Locally

> Requires **Node.js 18+ (LTS)**.

```bash
# 1. Install backend and frontend dependencies
npm run install:all

# 2. Copy environment template and fill in your MongoDB + Cloudinary + Admin values
cp .env.example .env

# 3. Create your Admin login securely in MongoDB
npm run seed

# 4. Start backend (port 5000) and frontend (port 5173) together
npm run dev
```

Open `http://localhost:5173`. Click the small **Login** button in the top-right corner and sign in with the `ADMIN_USERNAME` (or `ADMIN_EMAIL`) and `ADMIN_PASSWORD` you set in `.env`.

> Tip: To reset the seeded admin password from `.env`, run `npm run seed -- --force`.

---

## 4. Deploying to Render (Free Tier)

This repo includes a ready-to-use `render.yaml` Blueprint.

1. Push this project to a GitHub repository.
2. In **Render Dashboard**, click **New + → Blueprint** (or **Web Service**).
   - If using **Web Service** manually:
     - **Build Command**: `npm install && npm --prefix client install --include=dev && npm --prefix client run build`
     - **Start Command**: `npm start`
     - **Health Check Path**: `/api/health`
3. Add these Environment Variables in Render:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = your MongoDB Atlas URI
   - `JWT_SECRET` = strong random string (auto-generated via Blueprint)
   - `CLOUDINARY_CLOUD_NAME` = your Cloudinary cloud name
   - `CLOUDINARY_API_KEY` = your Cloudinary API key
   - `CLOUDINARY_API_SECRET` = your Cloudinary API secret
   - `CLOUDINARY_FOLDER` = `royal-stalls`
   - `ADMIN_USERNAME` = your desired admin username
   - `ADMIN_EMAIL` = your admin email
   - `ADMIN_PASSWORD` = strong admin password (min 8 chars)
   - `AUTO_SEED_ADMIN` = `true` (creates your admin account in MongoDB automatically on first boot if no admin exists yet — you can set this back to `false` after your first login)
4. Deploy! Verify health anytime at `https://<your-app>.onrender.com/api/health`.

---

## 5. Security & Ownership Architecture

| Route Prefix | Access | Purpose |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Server, DB & Cloudinary readiness check |
| `GET /api/public/*` | Public | List stalls and fetch stall best sellers + menu |
| `POST /api/auth/*` | Public / Auth | Login (username/email/stall ID), logout, session check, password change |
| `/api/admin/*` | `admin` only | Manage all stalls, photos, owner credentials, and cascade deletes |
| `/api/stall/*` | `stall` only | Strictly scoped to authenticated `req.stallId` — cannot view or modify other stalls |
