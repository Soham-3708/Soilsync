# SoilSync

A considered marketplace for buying, renting, and listing land. SoilSync is a production-feeling MVP built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **React Router v7**, and **Supabase** — with a complete local demo mode so the whole product can be explored before a backend is connected.

The design is intentionally quiet: warm off-white surfaces, charcoal type, champagne-gold accents, Instrument Serif display headings paired with Manrope, generous spacing, editorial land photography, and restrained motion (fade-up sections, gentle image zoom, card lift, and a navbar that settles in on scroll).

---

## Quick start

```bash
npm install
npm run dev       # http://localhost:5173
```

```bash
npm run build     # type-check + production bundle into dist/
npm run preview   # serve the production build locally
```

No environment variables are required to run the app. Without Supabase credentials it starts in **demo mode** (see below). Node 22.12+ is recommended (Vite 8 requirement).

### Share it publicly

The dev server already binds to all network interfaces (`0.0.0.0`). To expose it on a public HTTPS URL for remote visitors:

```bash
ngrok http 5173
```

Copy the `https://…ngrok-free.dev` URL from ngrok (or open `http://127.0.0.1:4040`). Ngrok's free tier shows a one-time “Visit Site” notice to each new visitor before loading SoilSync. `vite.config.ts` allows tunnel hostnames via `allowedHosts: true`. For a permanent public deployment, deploy the built `dist/` folder (for example on Vercel, Netlify, or Cloudflare Pages) and connect Supabase first.

---

## What's included

| Area | Details |
| --- | --- |
| **Homepage** | Full-bleed hero with the headline “Find Land. Build Your Future.”, Buy/Rent search bar with location and property type, featured listings, browse-by-category grid, How SoilSync works, List Your Land CTA, and footer. |
| **Browse listings** | Keyword/location search, Buy vs. Rent, quick property-type pills plus a full property-type list, price range, minimum acreage, sorting (newest, price, acreage), removable filter chips, URL-synced filters, empty state, and a mobile filter drawer. |
| **Property detail** | Photo gallery with keyboard-friendly lightbox, key facts, description, highlights, map link, owner card with phone, inquiry form, save-to-shortlist, and similar listings. |
| **Accounts** | Email/password sign in and registration with buyer/owner intent, redirect back to protected pages, and a responsive account menu. |
| **List Your Land** | Validated multi-section form: property type with a plain-language description, Buy/Rent pricing, location and contact, description and highlights, photos via drag-and-drop upload or image URL, live listing preview, cover photo selection, and editing existing listings. |
| **Owner dashboard** | Stats for total/live/in-review listings and inquiries, “My listings” with status badges, edit and delete (with confirmation), and an inquiries inbox with mail/phone links. |
| **Admin console** | Dark editorial header with platform stats, status tabs (All, Pending, Approved, Rejected), search, approve/reject/unlist, feature/unfeature on the homepage, and permanent delete with confirmation. |
| **Favorites** | Shortlist persisted in `localStorage`, available from listing cards and detail pages. |
| **Polish** | Responsive from 360 px up, skeleton loading states, toast notifications, accessible focus states, reduced-motion support, document titles, 404 page. |

### Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Homepage |
| `/properties` | Public | Search and filter listings (filters live in the query string) |
| `/properties/:id` | Public | Property detail (unpublished listings are visible only to their owner and admins) |
| `/login`, `/register` | Public | Authentication (`?next=` returns the visitor to a protected page) |
| `/list-land` | Signed in | Create a listing (submitted as `pending`) |
| `/dashboard` | Signed in | Owner dashboard: listings and inquiries |
| `/dashboard/listings/:id/edit` | Owner of listing or admin | Edit a listing (a rejected listing is resubmitted for review) |
| `/admin` | Admin only | Listing management console |

---

## Demo mode (default)

When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not set, SoilSync runs entirely in the browser:

- Catalog, users, inquiries, and sessions are persisted in `localStorage` under `soilsync.db.v1` and `soilsync.session.v1`.
- Uploaded photos are resized to a max width of 1280 px JPEG data URLs before being stored locally.
- Starting the app seeds 11 listings (8 approved / 3 pending, 6 featured, 2 rental listings), 4 inquiries, and 3 demo accounts.

### Demo accounts

All demo accounts use the password **`soilsync123`**. The sign-in page also offers one-click buttons for each role.

| Role | Email | What to try |
| --- | --- | --- |
| **Owner** | `owner@soilsync.com` | Elena Marsh — owns 5 listings (including 2 pending) and has 3 inquiries. Edit, delete, and list new land. |
| **Admin** | `admin@soilsync.com` | Avery Sinclair — approve or reject pending listings, feature/unfeature approved ones, search, and delete. |
| **Buyer** | `buyer@soilsync.com` | James Walker — save favorites and send inquiries. |

> Resetting demo data: open DevTools → Application → Local Storage and remove `soilsync.db.v1` (and `soilsync.session.v1`), then reload. The seed data is restored on the next visit. A full browser-context reset (or private window) works too.

### Try this flow

1. Sign in as **Owner** → **List new land** → submit a listing with a photo. It appears under “In review”.
2. Sign out and sign in as **Admin** → open **Admin console** → **Approve** and **Feature** the new listing.
3. Back on the homepage, the listing appears in the featured grid. Open it as a buyer and send an inquiry.
4. Sign in as the owner again → **Inquiries** tab to read the message.

---

## Connecting Supabase

### 1. Create a project

Create a project at [database.new](https://database.new). From **Project Settings → API**, copy the **Project URL** and the **anon public** key.

### 2. Apply the database schema

Open **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and run it. The schema is idempotent and sets up:

- `profiles` (one row per `auth.users` member), `properties`, and `inquiries`, with enum types and check constraints for the fields used by the UI.
- `handle_new_user()` trigger that creates a profile on sign-up (`full_name`, `phone`, and `role` are read from auth metadata; only `user` and `owner` can be self-selected).
- `enforce_property_insert()` and `protect_property_moderation()` triggers so members can only create `pending`, unfeatured listings for themselves, and cannot change ownership, `status`, `featured`, or `views` when editing (a rejected listing can be resubmitted as `pending`).
- `prepare_inquiry()` trigger so every inquiry is routed to the listing’s owner with the listing’s title, and only approved listings accept inquiries.
- Row Level Security on all three tables:
  - Public visitors can read approved listings and submit inquiries about them.
  - Owners can read/update/delete their own listings and read/delete inquiries addressed to them.
  - Admins can read and manage everything.
  - Profiles are visible only to their owner and admins (listing pages use the owner fields stored on `properties`).
- A public `property-images` storage bucket (10 MB limit; JPG/PNG/WebP/AVIF) with policies so anyone can view images and signed-in members can upload/update/delete files inside a folder named after their user id.

> **Storage policies:** the bucket is always created. The three `storage.objects` policies are applied in exception-safe blocks. If your Supabase project does not allow creating policies on `storage.objects` from SQL, add them manually in **Storage → Policies → property-images**:
>
> - **SELECT** for everyone: `bucket_id = 'property-images'`
> - **INSERT** for authenticated: `bucket_id = 'property-images' and (storage.foldername(name))[1] = auth.uid()::text`
> - **UPDATE / DELETE** for authenticated: same expression as INSERT.
>
> Without the INSERT policy, photo uploads fail with a storage permission error; pasting an image URL still works.

### 3. Load the starter catalog (optional)

Run [`supabase/seed.sql`](supabase/seed.sql) in the SQL Editor. It inserts the same 11 listings and 4 inquiries used in demo mode. Seed listings are owned by the marketplace (`owner_id = null`) so they appear in the admin console for moderation and on the public site once approved; their photos reference the bundled `/images/*.webp` assets. The seed is idempotent (`on conflict` upserts).

If you prefer an empty marketplace, skip this step — the public site will show its empty state until listings are approved.

### 4. Configure the front end

Create a `.env` file in the project root (see `.env.example`):

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Restart `npm run dev` (Vite reads env files at startup). When both values are present and valid, `api.ts` switches from the demo store to Supabase automatically — no code changes needed. With real Supabase credentials the built-in demo accounts no longer exist; create accounts through **Register** instead.

### 5. Create your admin account

1. Register a normal account in the running app (choose either intent).
2. In the SQL Editor, promote it:

```sql
update public.profiles
set role = 'admin'
where email = 'you@example.com';
```

3. Sign out and back in (or refresh). The account menu now shows **Admin console**, and `/admin` is accessible.

To make a buyer an owner (so their dashboard can hold listings), set `role = 'owner'` the same way — note that any signed-in member can already list land; the role mainly affects the label and default landing page.

### Auth settings worth knowing

- **Email confirmation:** if “Confirm email” is enabled under **Authentication → Sign In / Providers → Email**, new users see a “Check your inbox” screen after registering and must confirm before signing in. The app handles both cases. For frictionless local testing you can temporarily disable confirmation.
- **Site URL / redirect URLs:** authentication is email + password only (no OAuth or magic links), so the default localhost redirect settings are sufficient.
- **Deleting a user:** deleting an auth user cascades to `profiles`; their listings remain with `owner_id = null` so the catalog is not destroyed.

### How the app maps to the schema

| App method (`src/lib/api.ts`) | Supabase operation |
| --- | --- |
| `api.auth.signUp` / `signIn` / `signOut` | `supabase.auth.*`; profile metadata seeds the `handle_new_user` trigger, with a client-side profile upsert fallback |
| `api.properties.list({ status, ownerId, featured })` | `select * from properties` with RLS deciding what is visible |
| `api.properties.create` | `insert into properties` (`status: 'pending'`, `featured: false`) |
| `api.properties.update` | Admin patches may include `status`/`featured`; owner edits are filtered client-side and enforced again by triggers/RLS |
| `api.properties.remove` | Cascades to inquiries via the foreign key |
| `api.properties.listInquiries` | Owner: `owner_id = auth.uid()`; admin: all inquiries |
| `api.properties.createInquiry` | `insert into inquiries` (allowed for anon + authenticated) |
| `api.properties.uploadImage` | Uploads to `property-images/{userId}/…` and returns the public URL |

The app does not depend on generated database types: `normalizeProperty`, `normalizeProfile`, and `normalizeInquiry` in `src/lib/api.ts` convert rows into the domain types in `src/types.ts`.

---

## Project structure

```text
soilsync/
├─ index.html
├─ public/
│  ├─ favicon.svg
│  ├─ fonts/                  # self-hosted Manrope + Instrument Serif (woff2)
│  └─ images/                 # optimized WebP photography used by the UI and seed data
├─ src/
│  ├─ App.tsx                 # routes
│  ├─ main.tsx                # providers + router
│  ├─ index.css               # Tailwind v4 theme, component styles, motion
│  ├─ types.ts                # Profile, Property, Inquiry, enums/unions
│  ├─ data/seed.ts            # categories, demo accounts, seed listings + inquiries
│  ├─ lib/
│  │  ├─ supabase.ts          # client creation + configuration check
│  │  ├─ store.ts             # localStorage demo backend
│  │  ├─ api.ts               # unified data layer (Supabase or demo)
│  │  └─ format.ts            # currency, acreage, dates, validation helpers
│  ├─ context/
│  │  ├─ AuthContext.tsx
│  │  ├─ FavoritesContext.tsx
│  │  └─ ToastContext.tsx
│  ├─ components/             # Header, Footer, SearchBar, PropertyCard, ListingForm, …
│  └─ pages/                  # Home, Properties, PropertyDetail, Login, Register,
│                             # ListLand, EditListing, Dashboard, Admin, NotFound
├─ supabase/
│  ├─ schema.sql              # tables, triggers, RLS, storage bucket + policies
│  └─ seed.sql                # starter catalog + inquiries
├─ .env.example
└─ README.md
```

### Design tokens (`src/index.css`)

| Token | Value | Use |
| --- | --- | --- |
| `cream` | `#f7f5f0` | Page background |
| `paper` | `#fcfbf8` | Cards, forms, surfaces |
| `sand` | `#ede8de` | Section bands, chips, skeleton loaders |
| `ink` | `#232321` | Headings, primary buttons |
| `ink-soft` | `#3c3b37` | Body copy on paper |
| `muted` | `#736f67` | Secondary copy |
| `line` | `#e2dcd1` | Hairline borders |
| `gold` / `gold-dark` / `gold-light` | `#b49b6d` / `#927a4f` / `#d8c7a4` | Accents, eyebrows, focus rings |

Fonts and photography are served locally from `public/` — there are no runtime requests to Google Fonts or image CDNs.

---

## Notes & limitations

- **Listing image hosting:** in Supabase mode, uploaded files go to Supabase Storage; in demo mode they are compressed data URLs kept in `localStorage`. Very large numbers of uploads can exhaust the browser storage quota (roughly 5 MB per origin); demo saves fail gracefully, but use image URLs or Supabase for heavier testing.
- **Map:** the detail page links out to Google Maps using the listing’s latitude/longitude when present; there is no embedded map SDK.
- **Inquiries:** there is no email notification — owners read inquiries in their dashboard. Seeded listings have no owner login, so only admins see the seeded inquiries in Supabase mode.
- **Views:** the `views` column exists and is rendered through the normalizer, but the MVP does not increment it.
- **Payments / verification:** not part of this MVP; “Verified owner” is a presentation label.
