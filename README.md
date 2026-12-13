# Haus of Stack

Independent web hosting reviews, plan breakdowns, renewal pricing audits, and practical setup guides — powered by **React JS (Vite)**, **Node.js + Express**, **MongoDB + Mongoose**, and a full **Admin Panel CMS**.

## Features

- **Editorial Public Website**:
  - Alternating dark ink (`#151515`) and warm ivory (`#F3F1EB`) design system with lime (`#C8F03C`) & violet (`#6B46E5`) accents, `Space Grotesk` + `Inter` typography, and an animated SVG infrastructure stack hero.
  - Dynamic Home Page sections (Hero, Featured Article, Hosting Offers, Methodology/Trust Cards, Latest Posts, Interactive **1 / 12 / 24 / 48-month** Plan Comparison Strip, FAQ Accordion, Affiliate CTA Banner).
  - Content engines for **Blog (`/blog`)**, **Hosting Reviews (`/reviews`)** with scorecard/pros/cons/verdict/plans, **Setup Guides (`/guides`)**, **Compare (`/compare`)**, **Full-Text Search (`/search`)**, and **Static Pages** (`/about`, `/contact`, `/privacy-policy`, `/terms`, `/affiliate-disclosure`).
  - **Market Switcher (`US` / `IN`)** auto-detected from timezone (`Asia/Kolkata` -> `IN`) and persisted in `localStorage`.
  - **Affiliate Redirect Engine (`/go/:slug`)**: logs anonymized IP hash, market, placement, offer, plan, and user-agent before 302 redirecting. Destination URLs are never exposed in public JSON responses.
  - **SEO & Cookie Compliance**: `react-helmet-async`, JSON-LD (`Organization`, `WebSite` + `SearchAction`, `Article`, `Review`, `BreadcrumbList`, `FAQPage`), dynamic `/sitemap.xml` and `/robots.txt`, server-side HTML meta injection for crawlers, and consent-gated GA4/GTM loading.
- **Admin Panel (`/admin`)**:
  - Protected via `httpOnly` JWT cookie + CSRF double-submit token + `bcrypt` (12 rounds) + rate limiting + 15-minute lockout after 5 failed attempts.
  - **15 Control Centre Modules**: Dashboard (7/30d click chart & top posts), Unified TipTap Post/Review/Guide Editor (autosave, live preview, image/table/code blocks, SEO overrides, Trash/Restore, Bulk actions), Categories & Tags, Providers & Plans (drag-and-drop ordering + US/IN multi-term pricing), Affiliate Links + Click Logs CSV export, Drag-and-drop Home Page Builder, Navigation & Footer Editor, Static Pages Editor, Sharp/WebP Media Library (with in-use guard), Site Settings + Live CSS Theme Color Pickers, Subscribers (+ CSV export), Contact Inbox, Admin Users, Activity Audit Log, and Profile/Password management.

## Folder Structure

```text
hausofstack/
├── package.json            # Root monorepo scripts (dev, build, seed, test, lint)
├── client/                 # Vite + React 18 + Tailwind CSS frontend
│   ├── src/
│   │   ├── api/            # Axios + CSRF interceptor
│   │   ├── context/        # Market, Auth, Settings, Theme tokens, Toasts
│   │   ├── components/     # UI kit, Header/Footer, Editorial cards, SeoHead
│   │   └── pages/          # Public pages & /admin/* control centre
└── server/                 # Express + Mongoose backend
    ├── src/
    │   ├── config/         # Env & DB connector (MongoDB + optional in-memory mode)
    │   ├── middleware/     # JWT/CSRF auth, Zod validation, Multer/Sharp, Rate limiters
    │   ├── models/         # 16 Mongoose models with indexes
    │   ├── routes/         # public.routes, seo.routes, adminAuth.routes, admin.routes
    │   ├── scripts/        # seedAdmin.js, seedData.js, seedHelpers.js
    │   └── utils/          # HTML sanitizer, slugifier, CSV, activity log, SSR meta injection
    └── tests/              # Supertest + Node test runner API suite
```

## Prerequisites

- **Node.js** `>= 20` (tested on `v22.12.0`)
- **npm** `>= 10`
- **MongoDB** (local `mongod` or **MongoDB Atlas** connection string — or set `USE_IN_MEMORY_DB=true` in `server/.env` for zero-setup local evaluation)

## Installation

1. Install root, server, and client dependencies:

```bash
npm run install:all
```

2. Create environment files from templates:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

3. Edit `server/.env` with your MongoDB URI, `JWT_SECRET`, `IP_HASH_SALT`, and admin credentials.

## Environment Variables

### `server/.env`

| Variable | Description | Default |
|---|---|---|
| `NODE_ENV` | `development` or `production` | `development` |
| `PORT` | Express API port | `5000` |
| `MONGODB_URI` | MongoDB / Atlas connection URI | `mongodb://127.0.0.1:27017/hausofstack` |
| `USE_IN_MEMORY_DB` | Set `true` to auto-boot an ephemeral in-memory MongoDB for local testing | `false` |
| `CLIENT_URL` | Frontend origin URL | `http://localhost:5173` |
| `SITE_URL` | Canonical public URL for sitemap & meta tags | `http://localhost:5173` |
| `CORS_ORIGINS` | Comma-separated CORS whitelist | `http://localhost:5173,http://localhost:5000` |
| `JWT_SECRET` | Strong random secret (required in production) | — |
| `JWT_EXPIRES_IN` | JWT cookie lifetime | `7d` |
| `IP_HASH_SALT` | Random salt for SHA-256 IP anonymization | — |
| `ADMIN_NAME` | Initial seeded admin display name | `Haus Admin` |
| `ADMIN_EMAIL` | Initial seeded admin email | `admin@hausofstack.com` |
| `ADMIN_PASSWORD` | Initial seeded admin password | `ChangeMe123!` |
| `UPLOAD_DRIVER` | `local` or `cloudinary` | `local` |
| `MAX_UPLOAD_MB` | Max image upload size in MB | `5` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name (when `UPLOAD_DRIVER=cloudinary`) | — |
| `CLOUDINARY_API_KEY` | Cloudinary API key | — |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | — |

### `client/.env`

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Backend base URL (leave blank in dev to use Vite proxy) | `""` |
| `VITE_SITE_URL` | Public canonical site URL | `http://localhost:5173` |

## Commands

Run from the repository root:

```bash
# Seed initial admin user + 6 sample posts, providers, plans, FAQs, nav, settings
npm run seed

# Seed only the initial admin user from server/.env
npm run seed:admin

# Run both Express backend (port 5000) and Vite React frontend (port 5173)
npm run dev

# Build production React bundle into client/dist
npm run build

# Start production Express server (serves API + built SPA with SSR meta injection)
npm start

# Run automated backend tests (auth, lockout, CSRF, posts CRUD, /go/:slug, sitemap)
npm test

# Lint server and client code
npm run lint
```

## Admin Login & Changing Password

1. Seed the database (if not using `USE_IN_MEMORY_DB=true`): `npm run seed`
2. Start the app: `npm run dev`
3. Visit `http://localhost:5173/admin/login`
4. Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env` (default in `.env.example`: `admin@hausofstack.com` / `ChangeMe123!`).
5. **Change Password**: Open the Admin sidebar bottom-left profile card (`/admin/profile`) and submit the **Change Password** form, or reset another admin's password in **Admin Users** (`/admin/users`).

## SEO Strategy (Server-Side Meta Injection)

Because React is a Single Page Application, `server/src/app.js` intercepts requests to the built `client/dist/index.html` via `server/src/utils/htmlMeta.js` and injects dynamic `<title>`, `<meta name="description">`, canonical `<link>`, Open Graph, and Twitter tags directly from MongoDB for `/blog/:slug`, `/reviews/:slug`, `/guides/:slug`, and static pages. Search crawlers and social link unfurlers receive full metadata without needing headless Chromium prerendering.

## Deployment

### 1. Database (MongoDB Atlas)
- Create an M0/dedicated cluster on MongoDB Atlas, whitelist your backend host IP, and copy the `mongodb+srv://...` URI into `MONGODB_URI`.
- Run `MONGODB_URI="..." npm run seed` once from your machine or CI to create the admin user and initial content.

### 2. Backend (Render / Railway / VPS)
- Deploy `/server` with `NODE_ENV=production`, `USE_IN_MEMORY_DB=false`, strong `JWT_SECRET`, `IP_HASH_SALT`, `CORS_ORIGINS=https://yourdomain.com`, `CLIENT_URL=https://yourdomain.com`, `SITE_URL=https://yourdomain.com`.
- Set `UPLOAD_DRIVER=cloudinary` with Cloudinary credentials so uploaded images persist across container restarts.
- Start command: `npm start` (inside `/server`).

### 3. Frontend (Vercel / Netlify) or Single-Host Express
- **Option A (Separate static host)**: Deploy `/client` (`npm run build`, output `dist`), set `VITE_API_URL=https://api.yourdomain.com`, `VITE_SITE_URL=https://yourdomain.com`, and configure SPA rewrite (`/* -> /index.html`).
- **Option B (Unified Node host)**: Run `npm run build` then `npm start` from root — Express serves both `/api/*`, `/go/*`, `/sitemap.xml`, `/robots.txt`, and `client/dist` with dynamic server-side meta tag injection.
