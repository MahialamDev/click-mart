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
- **Deployment:** Next.js standalone output is configured for the included Node 24 Alpine Docker image; the README also identifies a Vercel deployment.

Package versions above are the declarations in `package.json`; caret ranges are not exact lockfile versions.

## Directory Structure and Responsibilities

```text
.
├── .agents/                         # Prisma agent skills and reference material
├── .claude/                         # Mirrored Prisma skills for Claude tooling
├── .github/
│   └── copilot-instructions.md      # Copilot reads PROJECT_CONTEXT.md before changes
├── .windsurf/                       # Mirrored Prisma skills for Windsurf tooling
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
    │   │   ├── auth/                # NextAuth, login, logout, me, refresh, register
    │   │   ├── cart/route.ts        # Authenticated cart GET/POST/PATCH/DELETE
    │   │   ├── device-info/         # Request IP/device utility
    │   │   ├── products/            # Product list/create, product-by-id, categories
    │   │   ├── test/route.ts        # Test endpoint
    │   │   └── users/               # User collection and user-by-id handlers
    │   ├── cart/page.tsx            # Cart screen
    │   ├── categories/page.tsx      # Category browsing screen
    │   ├── checkout/                # Checkout and order-confirm/[id] screens
    │   ├── contact/page.tsx         # Contact screen
    │   ├── dashboard/
    │   │   ├── layout.tsx           # Dashboard shell and role-dependent navigation
    │   │   ├── page.tsx              # Dashboard landing screen
    │   │   ├── profile/page.tsx      # Profile screen
    │   │   └── products/             # Product list/card, add-product, category, loading UI
    │   ├── hot-deals/page.tsx        # Deals screen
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
    │   ├── UI/                       # GoogleLoginBtn and shared ThemeToggle
    │   └── products/
    │       ├── Buttons/AddToCartButton.tsx
    │       ├── cards/ProductCard.tsx # Storefront product card
    │       └── details/              # Gallery, actions, info, description, tabs, reviews, badges
    ├── generated/prisma/             # Generated Prisma Client and model types (do not hand-edit)
    ├── Hooks/axiosInstance.ts        # Shared Axios API client
    ├── lib/
    │   ├── api-response.ts            # Standard API envelope and centralized route error handling
    │   ├── auth.ts                   # Resolve current user from JWT cookies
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

- Storefront: `/`, `/products`, `/products/[slug]`, `/categories`, `/hot-deals`, `/new-products`, `/cart`, `/checkout`, `/checkout/order-confirm/[id]`, and `/contact`.
- Authentication: `/login` and `/register`.
- Dashboard: `/dashboard`, `/dashboard/profile`, `/dashboard/products`, `/dashboard/products/add-products`, and `/dashboard/products/category`.
- API route handlers:
  - `/api/auth/[...nextauth]` (NextAuth GET/POST), `/api/auth/login` (POST), `/api/auth/register` (POST), `/api/auth/me` (GET), `/api/auth/refresh` (POST), and `/api/auth/logout` (POST).
  - `/api/products` (GET/POST), `/api/products/[id]` (GET), and `/api/products/categories` (GET/POST).
  - `/api/cart` (GET/POST/PATCH/DELETE), `/api/users` (GET/POST), `/api/users/[id]` (GET/PATCH), `/api/device-info` (GET), and `/api/test` (GET).

There are no server-action modules (`"use server"`) in the source inventory; application data operations are implemented as route handlers and client/server components.

## Established Patterns and Conventions

- The `@/*` TypeScript alias resolves to `src/*`.
- App Router route groups use parentheses, such as `(auth)` and `(ProductsPage)`, and do not become URL segments.
- Route entry points use Next.js names such as `page.tsx`, `layout.tsx`, and `route.ts`. Reusable React components and providers generally use PascalCase filenames; folder casing is mixed in this existing codebase (`Hooks`, `Provider`, `components`, `redux`), so preserve the local convention rather than renaming folders.
- Components that need browser APIs, event handlers, or React hooks are marked with `"use client"`; other pages and layouts default to server components.
- Dynamic route `params` are typed as promises in several handlers/pages, consistent with the Next.js version used here.
- Custom JSON API routes use `sendResponse` from `src/lib/api-response.ts` and return `{ success, statusCode, message, data?, meta?, errorDetails? }`; consumers should continue reading payloads from `data`. Product pagination is in `meta.pagination`.
- Every custom JSON API handler is wrapped with `withErrorHandler`; use `ApiError` for expected application failures and let the shared error mapper handle thrown JSON, Prisma, Zod, and unexpected errors. Production responses never include internal error details. The NextAuth catch-all route is an intentional exception because it must preserve NextAuth's OAuth protocol responses.
- User collection reads are admin-only; individual user reads/updates permit the account owner or an admin. User responses explicitly select public profile fields and omit password hashes. Product/category writes and cart changes also enforce authentication and relevant ownership/stock checks.
- Authenticated server-side requests can use `getCurrentUser()` from `src/lib/auth.ts`. JWT creation and verification are centralized in `src/lib/jwt.ts`.
- Shared requests use the Axios instance in `src/Hooks/axiosInstance.ts`. Browser requests use relative `/api`; server-side requests use `APP_URL`, then `VERCEL_URL`, then `http://localhost:3000`.
- Root providers are composed in `src/app/layout.tsx`. `src/Provider/ThemeProvider.tsx` wraps the application with `next-themes` using `attribute="data-theme"`, `defaultTheme="light"`, system preference support, and transition suppression. The root `<html>` uses `suppressHydrationWarning`; `src/components/UI/ThemeToggle.tsx` is the shared mounted-safe Sun/Moon toggle used by storefront and dashboard navigation. Toast notifications are provided by `react-hot-toast`.
- Styling is primarily Tailwind utility classes and DaisyUI component/theme tokens. The `light` and `dark` themes are defined in `src/app/globals.css`; use semantic surfaces (`bg-base-100`, `bg-base-200`), content (`text-base-content`), borders (`border-base-300`), and DaisyUI button/status variants rather than hardcoded light-only colors. Global form-control colors, theme definitions, and a small set of `@apply` utilities live in `src/app/globals.css`.
- Follow the formatting and naming used by the target file. There is no separate formatter configuration in the root.
- `next.config.ts` removes console calls from production bundles while retaining `console.error` and `console.warn`; never log credentials, request bodies, or other sensitive values.

## Database Schema and Data Access

Prisma models and enums are defined in `prisma/schema.prisma`. The schema uses CUID identifiers, timestamps on most entities, PostgreSQL, and a generated Prisma Client under `src/generated/prisma`.

### Models

- **User:** identity, optional password/profile image/phone, role, and relations to addresses, reviews, orders, cart, wishlist, and products added.
- **Product:** catalog fields, unique slug/SKU, pricing and inventory, category, creator, and relations to images, colors, features, wishlist entries, reviews, cart items, and order items.
- **Category:** unique name and slug, optional image, active flag, and products.
- **ProductImage**, **ProductColor**, and **ProductFeature:** ordered or descriptive product child records; product-owned records cascade on product deletion.
- **Wishlist:** user/product association, unique per pair.
- **Address:** delivery/contact data owned by a user and referenced by orders.
- **Reviews:** rating/comment/likes with one review per user/product pair.
- **Order:** user, delivery address, monetary totals, order status, payment method/status, timestamps, and items.
- **OrderItem:** product, quantity, and sale/cost prices captured for an order.
- **Cart:** one cart per user.
- **CartItem:** cart/product association, quantity, and optional color; unique per cart/product pair.

### Enums

- `Role`: `USER`, `ADMIN`.
- `OrderStatus`: `PENDING`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`.
- `PaymentMethod`: `COD`, `ONLINE`.
- `PaymentStatus`: `PENDING`, `PAID`, `FAILED`.

### Prisma and request patterns

- `src/lib/prisma.ts` builds a `pg.Pool`, wraps it with `PrismaPg`, and exports a shared Prisma Client; the client is cached on `globalThis` outside production to support development reloads.
- `prisma.config.ts` points the CLI at `prisma/schema.prisma` and `prisma/migrations`, reading `DATABASE_URL`.
- Product list reads use Prisma filtering, pagination, relation includes, and a separate count. Product detail and cart APIs also use explicit relation selection/includes.
- Database evolution is represented by the SQL files in `prisma/migrations/`; use Prisma migration workflows rather than editing generated client output.
- Monetary columns are currently `Float`; do not silently change their representation or semantics as part of unrelated work.
- The checkout and order-confirmation pages exist, and order models are present. The API inventory currently has no dedicated order route; verify the checkout implementation before assuming a complete persisted order/payment flow.

## Authentication and Client State

- Google OAuth is configured in the NextAuth route at `src/app/api/auth/[...nextauth]/route.ts`; its sign-in callback finds or creates a database user and issues the application's access/refresh JWT cookies.
- NextAuth uses `NEXTAUTH_SECRET`, falling back to the legacy `AUTH_SECRET` name, and enables debug logs only in development. Its `jwt` session has a 60-second maximum lifetime; app API authorization and logout use the custom HTTP-only JWT cookies.
- Email/password login is a separate endpoint at `/api/auth/login`; registration is at `/api/auth/register`. Passwords are hashed with `bcryptjs`.
- `src/lib/auth.ts` reads the `accessToken` and `refreshToken` cookies and resolves the user from the database. `/api/auth/me` can mint a replacement access token when the access token has expired.
- `src/proxy.ts` matches `/dashboard/:path*`, `/login/:path*`, and `/register/:path*`; it does not match or block `/api/auth/*`. It redirects unauthenticated dashboard requests to login. Inspect endpoint authorization before relying on Proxy for access control.
- `POST /api/auth/logout` clears both custom `accessToken`/`refreshToken` cookies and the NextAuth session, callback, and CSRF cookies.
- The Redux store currently contains only the `auth` reducer. `src/redux/features/cart/cartSlice.ts` exists but is not registered, and its current `setCart` reducer is a no-op. Cart persistence is represented separately by the Prisma-backed `/api/cart` endpoint.
- There is no identified external payment gateway integration in the package manifest or API route inventory.

## Environment, Setup, Build, and Deployment

### Environment variables

Never copy secret values into this document, source files, commits, or AI instructions. `.env*` is ignored by `.gitignore`; keep real environment files untracked and provide values through a local secret manager or deployment settings.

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
| `APP_URL` | Optional absolute application origin for server-side API requests |
| `VERCEL_URL` | Vercel-provided deployment hostname used as a server-side origin fallback |

`NODE_ENV` is also checked for production cookie settings, Prisma development caching, and NextAuth debug logging. `NEXT_PUBLIC_*` values are client-visible and must not contain secrets.

### Local development

1. Install a Node.js release compatible with the installed Next.js version and run `npm install`.
2. Create an ignored local `.env` or `.env.local` with the required environment variables; never use real production credentials in a shared sample.
3. Generate the Prisma Client with `npx prisma generate`.
4. For a fresh development database, apply the schema/migrations with the appropriate Prisma command (normally `npx prisma migrate dev`); for a deployment with committed migrations, use `npx prisma migrate deploy`.
5. Start the app using `npm run dev`.

Useful scripts from `package.json`:

- `npm run dev` — Next.js development server.
- `npm run build` — optimized production build.
- `npm run start` — serve a built Next.js app.
- `npm run lint` — run ESLint.

There is currently no test script and no `*.test.*` or `*.spec.*` file under `src`.

### Build and deployment

- `next.config.ts` sets `output: "standalone"` and allows remote images from Cloudinary, Google profile images, and selected image hosts.
- The production Next.js compiler removes console calls other than `error` and `warn`.
- The Dockerfile uses `node:24-alpine`, builds the standalone app, and runs its generated `server.js` as a non-root user on port `3000`.
- `compose.yml` builds the Docker image and loads runtime variables from `.env.production`. Keep that file out of version control and provide production credentials securely.
- `prisma.config.ts` imports `dotenv/config`, so Prisma CLI commands load local dotenv files.
- The README's setup text mentions MySQL and legacy variable names such as `JWT_SECRET`/`NEXTAUTH_SECRET`; use the schema and source references above as the current implementation until the README/configuration is reconciled.

## Current Project Status

### Implemented surfaces

- Storefront homepage, product listing/detail, category, hot-deal, and new-product pages.
- Login/register screens, Google OAuth wiring, custom email/password JWT endpoints, and user lookup.
- Cart page and authenticated Prisma-backed cart GET/POST/PATCH/DELETE operations, including quantity changes and removal.
- Checkout and order-confirmation screens, dashboard/profile views, product/category management screens, and product/user/device utility APIs.
- Profile name/image updates through the authenticated `/api/users/[id]` PATCH endpoint.
- Shared App Router loading and recoverable error UI.
- Site-wide light/dark theme switching through DaisyUI and `next-themes`, including storefront and dashboard controls.
- Standard JSON response envelopes and centralized error mapping for custom API routes, plus root-level `global-error.tsx` handling.
- PostgreSQL schema and a history of Prisma SQL migrations.

These are source-level capabilities; the existence of a page or API does not by itself establish that its production data flow, authorization, or external integrations are complete. Product edit/delete controls are intentionally disabled because those management operations are not implemented. Compare and wishlist navigation is also unavailable.

### Verification recorded during this repository analysis

- `npm run lint` **passed** with no errors or warnings after API/error-handling changes.
- `npm run build` **passed** with Next.js `16.3.0`, including TypeScript checking and static page generation.
- `git diff --check` **passed**.
- No `console.log` calls remain under `src`; the production compiler also strips console calls except `error` and `warn`.
- No automated test files or test runner script were found in the inspected source/package manifest.
