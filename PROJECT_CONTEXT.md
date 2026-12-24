# ClickMart Project Context

This file is the repository's working overview for maintainers and AI coding tools. Read it before making changes, then inspect the relevant source files for current implementation details. Update this document when architecture or conventions change.

## Project Overview

ClickMart is a full-stack e-commerce application. The repository contains storefront pages, a product-management dashboard, JSON API route handlers, authentication flows, and a PostgreSQL-backed Prisma data layer.

## Architecture and Tech Stack

- **Framework and router:** Next.js `16.3.0`, using the App Router under `src/app`. There is no Pages Router.
- **Language and UI:** TypeScript (`^5`), React and React DOM (`19.2.8`). TypeScript strict mode is enabled.
- **Database:** PostgreSQL. Prisma's datasource is explicitly `postgresql`; the README's MySQL reference is not reflected in the schema.
- **ORM and database driver:** Prisma CLI, Prisma Client, and `@prisma/adapter-pg` (`^7.9.1`), with `pg` (`^8.22.0`). Prisma Client is generated to `src/generated/prisma`.
- **Authentication:** NextAuth.js v4 (`^4.24.15`) with Google OAuth and a short-lived NextAuth JWT session, plus a separate email/password flow using `bcryptjs` and signed custom access/refresh JWT cookies. Custom HTTP-only JWT cookies remain the source of application authentication.
- **Client state:** Redux Toolkit (`^2.12.0`) with React-Redux (`^9.3.0`). The configured store currently registers the auth reducer only.
- **Styling:** Tailwind CSS v4 (`^4.3.3`) through the PostCSS plugin, DaisyUI (`^5.7.16`), and global CSS in `src/app/globals.css`. DaisyUI `light`/`dark` themes are synchronized to the document with `next-themes` (`^0.4.6`).
- **Other notable libraries:** Axios, React Hook Form, `react-hot-toast`, Lucide React, React Icons, Recharts, and `@paralleldrive/cuid2`.
- **Linting:** ESLint 9 with the Next.js Core Web Vitals and TypeScript configurations.
- **Deployment:** Next.js standalone output is enabled for the included Node 24 Alpine Docker image and other self-hosted builds; Vercel uses its platform-native Next.js output.

Package versions above are the declarations in `package.json`; caret ranges are not exact lockfile versions.

## Directory Structure and Responsibilities

```text
.
├── .agents/                         # Prisma agent skills and reference material
├── .claude/                         # Mirrored Prisma skills for Claude tooling
├── .github/
│   └── copilot-instructions.md      # Copilot reads PROJECT_CONTEXT.md before changes
├── .windsurf/                       # Mirrored Prisma skills for Windsurf tooling
├── scripts/                         # TypeScript maintenance scripts (including product seeding)
├── scricpts/                        # Existing product JSON and SVG seed assets (legacy misspelling)
├── prisma/
│   ├── migrations/                  # Ordered SQL migrations and migration_lock.toml
│   └── schema.prisma                # PostgreSQL models, enums, and relations
├── public/                          # Static SVGs and other public assets
└── src/
    ├── app/
    │   ├── (HomePage)/              # Hero.tsx, PopularProducts.tsx, SpecialBannersAndCategories.tsx
    │   ├── (ProductsPage)/products/ # Product list and [slug] detail route
    │   ├── (auth)/                  # login/{page,LoginForm}, register/page
    │   ├── api/
    │   │   ├── addresses/           # Authenticated saved-address management
    │   │   ├── admin/               # Site settings and seller/store moderation
    │   │   ├── auth/                # NextAuth, login, logout, me, refresh, register
    │   │   ├── cart/route.ts        # Account cart APIs and public guest-product lookup
    │   │   ├── courier/             # Pathao location lookup
    │   │   ├── device-info/         # Request IP/device utility
    │   │   ├── orders/              # Guest/account order creation, management and courier dispatch
    │   │   ├── products/            # Product list/create, product-by-id/reviews, categories
    │   │   ├── reviews/             # Review replies and review/reply moderation
    │   │   ├── settings/            # Courier settings
    │   │   ├── site-settings/      # Public site settings
    │   │   ├── stores/              # Seller application and profile APIs
    │   │   ├── test/route.ts        # Test endpoint
    │   │   └── users/               # User collection and user-by-id handlers
    │   ├── cart/page.tsx            # Cart screen
    │   ├── categories/page.tsx      # Category browsing screen
    │   ├── checkout/                # Checkout and order-confirm/[id] screens
    │   ├── contact/page.tsx         # Contact screen
    │   ├── dashboard/
    │   │   ├── layout.tsx           # Dashboard shell and role-dependent navigation
    │   │   ├── DashboardHeader.tsx   # Route-aware dashboard header and profile actions
    │   │   ├── page.tsx              # Role-based dashboard overview router
    │   │   ├── AdminOverview.tsx     # Admin marketplace metrics and trends
    │   │   ├── SellerOverview.tsx    # Store-scoped seller metrics and trends
    │   │   ├── OverviewContent.tsx   # Shared dashboard metrics and recent orders
    │   │   ├── OrderTrendChart.tsx   # Seven-day revenue/order area chart
    │   │   ├── overview-data.ts     # Aggregated role-scoped overview queries
    │   │   ├── orders/               # Store/platform order management and dispatch
    │   │   ├── products/             # Product list/card, add-product, category, loading UI
    │   │   ├── profile/page.tsx      # Profile screen
    │   │   ├── reviews/              # Store/platform review moderation
    │   │   ├── sellers/              # Admin seller approvals
    │   │   ├── settings/courier/     # Seller/platform courier credentials
    │   │   ├── site-settings/        # Admin website customizer
    │   │   └── store-profile/        # Seller store profile editing
    │   ├── hot-deals/page.tsx        # Deals screen
    │   ├── store/                    # Approved store directory and [slug] storefront
    │   ├── new-products/page.tsx     # New products screen
    │   ├── globals.css               # Tailwind/DaisyUI theme and utilities
    │   ├── layout.tsx                # Metadata, shared shell, providers, toaster
    │   ├── error.tsx                 # Shared route error boundary and retry UI
    │   ├── global-error.tsx          # Root-layout error boundary and retry UI
    │   ├── loading.tsx               # Shared App Router loading fallback
    │   ├── not-found.tsx             # App-level not-found UI
    │   └── page.tsx                  # Homepage composition
    ├── components/
    │   ├── DeviceInfo.tsx            # Device information UI
    │   ├── Layout/                   # Navbar, MobileNavbar, MobileViewIcon, Footer
    │   ├── UI/                       # GoogleLoginBtn, ImageUpload, and shared ThemeToggle
    │   └── products/
    │       ├── Buttons/AddToCartButton.tsx
    │       ├── cards/ProductCard.tsx # Storefront product card
    │       └── details/              # Gallery, actions, info, description, tabs, reviews, badges
    ├── generated/prisma/             # Generated Prisma Client and model types (do not hand-edit)
    ├── Hooks/axiosInstance.ts        # Shared Axios API client
    ├── lib/
    │   ├── api-response.ts            # Standard API envelope and centralized route error handling
    │   ├── auth.ts                   # Resolve current user from JWT cookies
    │   ├── guest-cart.ts             # Browser-local cart persistence and guest product lookup
    │   ├── client-auth.ts            # Client auth API wrappers
    │   ├── jwt.ts                    # Access/refresh token signing and verification
    │   └── prisma.ts                 # Prisma Client and PostgreSQL pool singleton
    ├── Provider/                     # AuthInitializer, NextAuthProvider, ReduxProvider, ThemeProvider
    ├── proxy.ts                      # Dashboard/auth route matching and redirect guard
    ├── redux/
    │   ├── features/auth/authSlice.ts # Auth state and user type
    │   ├── features/cart/cartSlice.ts # Cart slice (not registered in the store)
    │   └── store.ts                  # Redux store and RootState/AppDispatch types
    └── types/product.ts              # Shared product domain type
```

Root configuration includes `package.json`/`package-lock.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `prisma.config.ts`, `Dockerfile`, `compose.yml`, `.dockerignore`, `.gitignore`, `README.md`, `AGENTS.md`, and `CLAUDE.md`. Generated Prisma code is not hand-maintained; `.gitignore` excludes `src/generated/prisma`.

### Main route inventory

- Storefront: `/`, `/products`, `/products/[slug]`, `/store`, `/store/[slug]`, `/categories`, `/hot-deals`, `/new-products`, `/cart`, `/checkout`, `/checkout/order-confirm/[id]`, and `/contact`.
- Seller applications: `/become-a-seller`; admin review: `/dashboard/sellers`.
- Authentication: `/login` and `/register`.
- Dashboard: `/dashboard`, `/dashboard/profile`, `/dashboard/products`, `/dashboard/products/add-products`, `/dashboard/products/category`, `/dashboard/orders`, `/dashboard/reviews`, `/dashboard/sellers`, `/dashboard/settings/courier`, `/dashboard/site-settings`, and `/dashboard/store-profile`.
- API route handlers:
  - `/api/auth/[...nextauth]` (NextAuth GET/POST), `/api/auth/login` (POST), `/api/auth/demo-login` (POST), `/api/auth/register` (POST), `/api/auth/me` (GET), `/api/auth/refresh` (POST), and `/api/auth/logout` (POST).
  - `/api/products` (GET/POST), `/api/products/[id]` (GET), `/api/products/[id]/reviews` (GET/POST), and `/api/products/categories` (GET/POST).
  - `/api/stores/apply` (POST) and `/api/admin/stores/[id]/status` (PATCH).
  - `/api/stores/profile` (GET/PATCH), `/api/site-settings` (GET), `/api/admin/site-settings` (GET/PUT), `/api/settings/courier` (GET/PUT), and `/api/courier/pathao/locations` (GET).
  - `/api/reviews/[reviewId]` (DELETE), `/api/reviews/[reviewId]/replies` (POST), and `/api/reviews/replies/[replyId]` (DELETE).
  - `/api/cart` (GET/POST/PATCH/DELETE), `/api/orders` (GET/POST), `/api/orders/[id]` (PATCH), `/api/orders/[id]/dispatch` (POST), `/api/addresses` (GET/POST), `/api/addresses/[id]` (PATCH/DELETE), `/api/users` (GET/POST), `/api/users/[id]` (GET/PATCH), `/api/device-info` (GET), and `/api/test` (GET).

There are no server-action modules (`"use server"`) in the source inventory; application data operations are implemented as route handlers and client/server components.

## Established Patterns and Conventions

- The `@/*` TypeScript alias resolves to `src/*`.
- App Router route groups use parentheses, such as `(auth)` and `(ProductsPage)`, and do not become URL segments.
- Route entry points use Next.js names such as `page.tsx`, `layout.tsx`, and `route.ts`. Reusable React components and providers generally use PascalCase filenames; folder casing is mixed in this existing codebase (`Hooks`, `Provider`, `components`, `redux`), so preserve the local convention rather than renaming folders.
- Components that need browser APIs, event handlers, or React hooks are marked with `"use client"`; other pages and layouts default to server components.
- Dynamic route `params` are typed as promises in several handlers/pages, consistent with the Next.js version used here.
- Custom JSON API routes use `sendResponse` from `src/lib/api-response.ts` and return `{ success, statusCode, message, data?, meta?, errorDetails? }`; consumers should continue reading payloads from `data`. Product pagination is in `meta.pagination`.
- Every custom JSON API handler is wrapped with `withErrorHandler`; use `ApiError` for expected application failures and let the shared error mapper handle thrown JSON, Prisma, Zod, and unexpected errors. Production responses never include internal error details. The NextAuth catch-all route is an intentional exception because it must preserve NextAuth's OAuth protocol responses.
- User collection reads are admin-only; individual user reads/updates permit the account owner or an admin. User responses explicitly select public profile fields and omit password hashes. Product/category writes and account-cart changes enforce authentication and relevant ownership/stock checks; guest cart entries remain client-side and are revalidated against current product data and stock before checkout.
- Seller applications are restricted to authenticated `USER` accounts; `/become-a-seller` is publicly discoverable and shows the application overview to visitors before sign-in. Store-status mutations are admin-only; approval promotes the owner to `SELLER`, while rejecting or suspending an approved store demotes that role. Sellers can create products only when their store is approved, and those products are assigned to that store. Public product APIs and `/store/[slug]` expose only products from approved stores; legacy products with no store remain visible.
- Authenticated server-side requests can use `getCurrentUser()` from `src/lib/auth.ts`. JWT creation and verification are centralized in `src/lib/jwt.ts`.
- Shared requests use the Axios instance in `src/Hooks/axiosInstance.ts`. Browser requests use relative `/api`; Vercel production server-side requests prefer `VERCEL_PROJECT_PRODUCTION_URL` to avoid protected per-deployment URLs, then fall back to `APP_URL`, `VERCEL_URL`, and `http://localhost:3000`.
- The existing `src/components/UI/SearchForm.tsx` keeps its Navbar layout while debouncing product suggestions by 300ms and submitting to `/products?search=...`; search submissions preserve active listing filters. The `/products` Server Component awaits its `searchParams` and fetches products/categories, while its filter drawer writes filter state to the URL for refresh/navigation persistence.
- Root providers are composed in `src/app/layout.tsx`. `src/Provider/ThemeProvider.tsx` wraps the application with `next-themes` using `attribute="data-theme"`, `defaultTheme="light"`, system preference support, and transition suppression. The root `<html>` uses `suppressHydrationWarning`; `src/components/UI/ThemeToggle.tsx` is the shared mounted-safe Sun/Moon toggle used by storefront and dashboard navigation. Toast notifications are provided by `react-hot-toast`.
- Styling is primarily Tailwind utility classes and DaisyUI component/theme tokens. The `light` and `dark` themes are defined in `src/app/globals.css`; use semantic surfaces (`bg-base-100`, `bg-base-200`), content (`text-base-content`), borders (`border-base-300`), and DaisyUI button/status variants rather than hardcoded light-only colors. Global form-control colors, theme definitions, and a small set of `@apply` utilities live in `src/app/globals.css`.
- Follow the formatting and naming used by the target file. There is no separate formatter configuration in the root.
- `next.config.ts` removes console calls from production bundles while retaining `console.error` and `console.warn`; never log credentials, request bodies, or other sensitive values.

## Database Schema and Data Access

Prisma models and enums are defined in `prisma/schema.prisma`. The schema uses CUID identifiers, timestamps on most entities, PostgreSQL, and a generated Prisma Client under `src/generated/prisma`.

### Models

- **User:** identity, optional password/profile image/phone, `USER`/`SELLER`/`ADMIN` role, an `isDemo` marker, and relations to addresses, reviews, orders, cart, wishlist, products added, and an optional owned store.
- **Product:** catalog fields, unique slug/SKU, pricing and inventory, category, creator, optional `storeId` for backward compatibility, and relations to images, colors, features, wishlist entries, reviews, cart items, and order items.
- **Category:** unique name and slug, optional image, active flag, and products.
- **Store:** unique slug and unique owner relation, optional public profile/contact fields, `PENDING`/`APPROVED`/`REJECTED`/`SUSPENDED` status, products, orders, and optional courier configuration. Store applications default to `PENDING`; only approved stores are publicly visible.
- **SiteSettings:** singleton-style `"default"` ID with site identity, hero, and contact/social customization fields. Admins manage it through `/dashboard/site-settings` and `/api/admin/site-settings`; public settings are read through `/api/site-settings`.
- **StoreCourierConfig:** encrypted Steadfast/Pathao credential fields, environment selection, one optional store relation, and a reserved `"platform"` config ID for administrators. API responses expose masked credentials only.
- **ProductImage**, **ProductColor**, and **ProductFeature:** product child records. `ProductImage` stores a required `url`, optional `alt`, and `sortOrder` (default 0); product-owned records cascade on product deletion.
- **Wishlist:** user/product association, unique per pair.
- **Address:** delivery/contact data owned by a user and optionally referenced by orders.
- **Reviews:** rating/comment/likes with one review per user/product pair, related user/product, and chronological nested replies. Product review rating/count summaries are synchronized when reviews are added or deleted.
- **ReviewReply:** comment, review/user relations, admin/store reply markers, and timestamps; deleting a review cascades to its replies.
- **Order:** optional user and saved-address relations, customer/delivery snapshots, optional store, monetary totals, order/payment status, courier provider/consignment/tracking/dispatch status, timestamps, and items. Guest orders retain contact and shipping details without requiring an account; multi-store checkout creates one order per store.
- **OrderItem:** product, quantity, and sale/cost prices captured for an order.
- **Cart:** one cart per user.
- **CartItem:** cart/product association, quantity, and optional color; unique per cart/product pair.

### Enums

- `Role`: `USER`, `SELLER`, `ADMIN`.
- `StoreStatus`: `PENDING`, `APPROVED`, `REJECTED`, `SUSPENDED`.
- `OrderStatus`: `PENDING`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`.
- `PaymentMethod`: `COD`, `ONLINE`.
- `PaymentStatus`: `PENDING`, `PAID`, `FAILED`.
- `CourierProvider`: `STEADFAST`, `PATHAO`; `CourierEnvironment`: `SANDBOX`, `LIVE`; `CourierDispatchStatus`: `NOT_SENT`, `PROCESSING`, `SENT`, `FAILED`.

### Prisma and request patterns

- `src/lib/prisma.ts` builds a `pg.Pool`, wraps it with `PrismaPg`, and exports a shared Prisma Client; the client is cached on `globalThis` outside production to support development reloads.
- `prisma.config.ts` points the CLI at `prisma/schema.prisma` and `prisma/migrations`, reading `DATABASE_URL`.
- Product list reads use Prisma filtering, pagination, relation includes, and a separate count. Product detail and cart APIs also use explicit relation selection/includes.
- Product detail ratings and review counts are derived from persisted `Reviews` rows; product-list ratings remain the product catalog's existing stored values.
- `GET /api/products/[productId]/reviews` returns public reviewer/reply profiles, chronological nested replies, average rating, total reviews, and a 5-to-1-star breakdown. The verified-purchase badge is only set for a delivered order containing that product.
- Review creation and replies require the custom JWT-cookie authenticated user. The database unique key prevents duplicate product reviews; duplicate attempts return `409`. Admin replies are marked automatically from the authenticated user's role. Review owners can delete their own review/replies, and admins can moderate any review/reply.
- Seller replies are permitted only on reviews for that seller's approved store products; admin replies are marked as official, and seller replies are marked as store replies.
- Review creation/deletion updates `Product.rating` and `Product.totalReviews` transactionally. The product detail review UI loads the full thread from the review API and uses the Redux custom-auth state for form visibility and moderation controls.
- `GET /api/products` searches title, description, brand, SKU, and category name case-insensitively; category filters accept repeated IDs or slugs, price/stock/rating filters combine with search, and sort/page/limit are reflected in pagination metadata.
- Product creation accepts `images` as `{ url, alt? }[]` and creates related `ProductImage` rows. The dashboard uploader sends files directly to Cloudinary and submits their `secure_url` values through the existing `/api/products` payload.
- Store applications use the shared Cloudinary `ImageUpload` component for an optional logo. Admin approval/status changes run transactionally with owner-role updates; the admin page lists store contact/profile details and product counts.
- `/store/[slug]` renders only approved store profiles and uses the existing product API with its `store` slug filter for searchable, category-filterable, sorted, paginated catalogs. Product cards and detail pages link to approved seller storefronts.
- The seller dashboard entry links to `/dashboard/products`; that page filters a seller's list to their own approved store and is request-rendered rather than fetched during static build generation.
- Dashboard APIs authorize by role and resolve a seller's store from the authenticated user; seller product/review/order/profile/courier operations are scoped to that store, while admins can manage platform-wide data.
- `/api/orders` accepts either an authenticated account cart plus submitted device-cart lines, or an explicit guest checkout with validated contact/address details. It calculates prices from current database products, combines duplicate product quantities, groups orders by store, atomically decrements stock, clears only the account cart within the transaction, and returns all created order IDs. The browser clears its device cart only after order creation succeeds. Serializable inventory conflicts return `409`; order status changes are exposed through `/api/orders/[id]`.
- Guest cart lines (`productId`, quantity, optional color, and a product snapshot) are persisted in browser `localStorage` through `src/lib/guest-cart.ts`; product details are refreshed through the public `/api/cart?guestProductId=...` lookup, with local snapshots and individual product lookups as fallbacks. When signed in, cart pages and badges show account-cart plus device-cart quantities. An authenticated add transfers a matching device-cart quantity and adds the clicked quantity once, then removes the device entry after the API succeeds. When signed out, only device-cart entries are shown.
- Checkout uses persisted user addresses from `/api/addresses` for signed-in customers and collects name, optional email, phone, city, and delivery address for guests. Orders store customer/shipping snapshots so seller dispatch still works without an account or saved Address. Delivery charges are currently fixed per store group (inside Dhaka 70, outside 130). Online payment is not integrated: ONLINE orders stay unpaid and cannot be dispatched until marked paid.
- `/dashboard/orders` allows admins to manage all orders and sellers to manage only their store's orders. Dispatch routes use saved credentials, persist courier state and tracking identifiers, and block unpaid orders. Pathao dispatch uses city/zone/area selection; its parcel weight is currently fixed at 0.5 kg because Product has no weight field.
- Courier credentials are encrypted with AES-256-GCM in `src/lib/crypto.ts`. `COURIER_ENCRYPTION_KEY` must encode exactly 32 bytes as hex or base64; configure a stable production key before saving or using courier settings. Pathao access tokens are cached in-process and cleared when credentials change.
- `/dashboard/site-settings` and the admin settings API manage branding and contact data. The shared `SiteSettingsProvider` feeds the Navbar, Hero, and Footer; absent settings use the existing ClickMart defaults.
- `scripts/seed-products.ts` reads `scripts/products.json` when present, otherwise the existing `scricpts/products.json`; local SVGs resolve beside the selected JSON. It maps `name` to `title`, category names to `categoryId`, `discountPercent` to the schema's `discount` string, `reviewCount` to `totalReviews`, and feature strings to `ProductFeature` rows. It uploads local images to Cloudinary and uses custom access/refresh cookies for authenticated API requests. Category creation requires an ADMIN token. Dataset-only fields without Product/API equivalents are intentionally omitted.
- The product creation API accepts optional numeric `rating` and integer `totalReviews` values in addition to the dashboard form fields; absent values continue to use Prisma defaults.
- Database evolution is represented by the SQL files in `prisma/migrations/`; use Prisma migration workflows rather than editing generated client output. The current marketplace schema additions were synchronized with `prisma db push` and do not yet have a committed migration.
- Monetary columns are currently `Float`; do not silently change their representation or semantics as part of unrelated work.
- Courier dispatch has not been validated against live merchant credentials. No online payment gateway is integrated; ONLINE orders remain pending and require an external payment confirmation before dispatch.

## Authentication and Client State

- Google OAuth is configured in the NextAuth route at `src/app/api/auth/[...nextauth]/route.ts`; its sign-in callback finds or creates a database user and issues the application's access/refresh JWT cookies.
- NextAuth uses `NEXTAUTH_SECRET`, falling back to the legacy `AUTH_SECRET` name, and enables debug logs only in development. Its `jwt` session has a 60-second maximum lifetime; app API authorization and logout use the custom HTTP-only JWT cookies.
- Email/password login is a separate endpoint at `/api/auth/login`; registration is at `/api/auth/register`. Passwords are hashed with `bcryptjs`.
- The login page offers server-side quick access to seeded Admin, Seller, and User demo accounts through `/api/auth/demo-login`; demo credentials are not sent to the browser, and demo users are blocked from mutating non-auth API data.
- `src/lib/auth.ts` reads the `accessToken` and `refreshToken` cookies and resolves the user from the database. `/api/auth/me` can mint a replacement access token when the access token has expired.
- `src/proxy.ts` matches `/dashboard/:path*`, `/login/:path*`, and `/register/:path*`; it does not match or block `/api/auth/*`. It redirects unauthenticated dashboard requests to login. Inspect endpoint authorization before relying on Proxy for access control.
- `POST /api/auth/logout` clears both custom `accessToken`/`refreshToken` cookies and the NextAuth session, callback, and CSRF cookies.
- The Redux store currently contains only the `auth` reducer. `src/redux/features/cart/cartSlice.ts` exists but is not registered, and its current `setCart` reducer is a no-op. Authenticated cart persistence uses Prisma `/api/cart`; unauthenticated/device cart persistence uses `localStorage`. Navbar and mobile badges sum the signed-in account cart and device cart, or show only the device cart when signed out. Login does not automatically discard device items; logout hides the account cart but leaves remaining device entries intact.
- There is no identified external payment gateway integration in the package manifest or API route inventory.

## Environment, Setup, Build, and Deployment

### Environment variables

Never copy secret values into this document, source files, commits, or AI instructions. `.env*` is ignored by `.gitignore` and excluded from Vercel deployments by `.vercelignore`; keep real environment files untracked and provide deployment values through platform settings.

The source currently reads or uses these variable names:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection used by Prisma CLI and the `pg` pool |
| `ACCESS_TOKEN_SECRET` | Signs/verifies access JWTs |
| `REFRESH_TOKEN_SECRET` | Signs/verifies refresh JWTs |
| `GOOGLE_CLIENT_ID` | Google OAuth client identifier |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `NEXTAUTH_SECRET` | NextAuth secret; the route supports the legacy `AUTH_SECRET` alias |
| `NEXTAUTH_URL` | Optional canonical NextAuth URL; local development can infer the request origin |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary upload endpoint name, exposed to the browser |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Cloudinary unsigned upload preset, exposed to the browser |
| `SEED_ACCESS_TOKEN` | Local-only custom access token for the product seeding script |
| `SEED_REFRESH_TOKEN` | Local-only custom refresh token for the product seeding script |
| `COURIER_ENCRYPTION_KEY` | Server-only stable key encoding exactly 32 bytes as hex or base64 for AES-256-GCM courier credential encryption |
| `APP_URL` | Optional absolute application origin for server-side API requests |
| `VERCEL_URL` | Vercel-provided deployment hostname used as a server-side origin fallback |

`NODE_ENV` is also checked for production cookie settings, Prisma development caching, and NextAuth debug logging. `NEXT_PUBLIC_*` values are client-visible and must not contain secrets.

The dashboard product-image uploader requires the Cloudinary cloud name and an unsigned upload preset. It uploads images to the `click_mart_products` folder, rejects non-image files and files over 5MB, and keeps only Cloudinary `secure_url` values in the product form payload. Cloudinary image delivery is already allowed by `images.remotePatterns` in `next.config.ts`.

### Local development

1. Install a Node.js release compatible with the installed Next.js version and run `npm install`.
2. Create an ignored local `.env` or `.env.local` with the required environment variables; never use real production credentials in a shared sample.
3. Generate the Prisma Client with `npx prisma generate`.
4. For a fresh development database, apply committed migrations with `npx prisma migrate dev`; when working with schema changes that have only been synchronized via `db push`, run `npx prisma db push` and `npx prisma generate`. For deployment, use committed migrations with `npx prisma migrate deploy`.
5. Start the app using `npm run dev`.

Useful scripts from `package.json`:

- `npm run dev` — Next.js development server.
- `npm run build` — optimized production build.
- `npm run start` — serve a built Next.js app.
- `npm run lint` — run ESLint.
- `npm run seed:products` — upload local product images and seed supported product fields through the local API at `http://localhost:3000`; requires seed tokens and Cloudinary upload settings in `.env`.
- `npx tsx scripts/add-demo-user-column.ts` — safely add the demo-user marker column to an existing database.
- `npm run demo-user` — create or update the three local demo accounts; requires the `isDemo` column to exist.

There is currently no test script and no `*.test.*` or `*.spec.*` file under `src`.

### Build and deployment

- `next.config.ts` enables `output: "standalone"` outside Vercel and allows remote images from Cloudinary, Google profile images, and selected image hosts. Vercel uses its platform-native Next.js output.
- The production Next.js compiler removes console calls other than `error` and `warn`.
- The Dockerfile uses `node:24-alpine`, builds the standalone app, and runs its generated `server.js` as a non-root user on port `3000`.
- `compose.yml` builds the Docker image and loads runtime variables from `.env.production`. Keep that file out of version control and provide production credentials securely.
- `prisma.config.ts` imports `dotenv/config`, so Prisma CLI commands load local dotenv files.
- The README's setup text mentions MySQL and legacy variable names such as `JWT_SECRET`/`NEXTAUTH_SECRET`; use the schema and source references above as the current implementation until the README/configuration is reconciled.

## Current Project Status

### Implemented surfaces

- Storefront homepage, product listing/detail, category, hot-deal, and new-product pages.
- Homepage hero carousel, promo cards, and popular-product grid use live product data, with categories loaded from the categories API; Hot Deals lists in-stock products with a real price reduction and computes savings from their original prices.
- Product detail pages use a dedicated route-level skeleton that mirrors the gallery, purchase panel, service badges, and tabs while product data loads.
- Dynamic case-insensitive product search, category/price/stock/rating filters, sorting, URL-synced filter controls, numbered pagination, and a product-card loading skeleton on the product listing.
- Product review and nested-reply experience with rating summaries, verified-purchase indicators, cookie-authenticated submissions, official-store reply badges, and owner/admin deletion controls.
- Login/register screens, Google OAuth wiring, custom email/password JWT endpoints, and user lookup.
- Cart page with separate localStorage guest cart and Prisma account cart; signed-in views show both, signed-out views show only local entries, with quantity changes/removal for each source.
- Product-detail Buy Now adds the selected product, quantity, and color to the guest device cart or authenticated account cart before navigating to checkout.
- Checkout and order-confirmation screens, dashboard/profile views, product/category management screens, and product/user/device utility APIs.
- Guest and authenticated checkout, persisted address options for account holders, guest contact/shipping snapshots, and multi-store orders with transactional stock decrements, store-scoped order management, and courier-dispatch tracking.
- Profile name/image updates through the authenticated `/api/users/[id]` PATCH endpoint.
- Dashboard product creation with direct Cloudinary image uploads mapped to the `ProductImage` relation.
- Seller application submission with Cloudinary store-logo upload, admin approval/rejection/suspension, seller role promotion/demotion, approved-store product ownership, and public `/store/[slug]` storefronts.
- Product batch seeding from JSON through authenticated local APIs, with per-product error reporting and token refresh.
- Shared App Router loading and recoverable error UI.
- Site-wide light/dark theme switching through DaisyUI and `next-themes`, including storefront and dashboard controls.
- Standard JSON response envelopes and centralized error mapping for custom API routes, plus root-level `global-error.tsx` handling.
- PostgreSQL schema and a history of Prisma SQL migrations.
- Role-specific seller/admin dashboard navigation and management for products, reviews, orders, store profiles, courier credentials, and site customization are implemented. Courier credentials are AES-256-GCM encrypted and masked in settings responses.
- Marketplace `Store`, `SiteSettings`, order courier-tracking, and courier-configuration schema changes were synchronized with `prisma db push`; these latest changes do not yet have a committed migration.

These are source-level capabilities; the existence of a page or API does not by itself establish that its production data flow, authorization, or external integrations are complete. Live courier integration requires valid merchant credentials and has not been end-to-end tested. Online payment is not integrated. Product deletion is rejected when order or review history exists to preserve historical references. Compare and wishlist navigation is also unavailable.

### Verification recorded during this repository analysis

- `npm run lint`, `npx tsc --noEmit`, and `npm run build` **passed** for the marketplace dashboard/order/customization implementation.
- Prisma schema validation, `prisma db push`, and `prisma generate` **passed** for the schema updates.
- `git diff --check` **passed** after final edits.
- No `console.log` calls remain under `src`; the production compiler also strips console calls except `error` and `warn`.
- No automated test files or test runner script were found in the inspected source/package manifest.
