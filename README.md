# ClickMart

ClickMart is a full-stack multi-vendor e-commerce application built with Next.js 16 App Router, TypeScript, PostgreSQL, Prisma 7, and Redux Toolkit. It includes a customer storefront, account authentication, guest and account carts, multi-store checkout, plus seller and admin dashboards.

- **Live Demo:** [click-mart-bd.vercel.app](https://click-mart-bd.vercel.app/)
- **Repository:** [github.com/MahialamDev/click-mart](https://github.com/MahialamDev/click-mart)

## Features

### Storefront & Customer Accounts
- Homepage hero carousel, popular products, category browsing, and active in-stock deals.
- Searchable, filterable, sortable, and paginated product catalog.
- Product detail pages with image gallery, inventory status, features, reviews, seller/admin replies, and verified-purchase labels.
- Public storefronts for approved sellers (`/store/[slug]`), categories, new arrivals, and hot deals.
- Searchable directory of approved seller stores at `/store`, with live product counts.
- Email/password registration and login, plus optional Google OAuth sign-in.
- Browser-persisted guest cart and PostgreSQL-backed account cart with server-side price and stock revalidation before checkout.
- Guest and signed-in checkout, saved addresses, order confirmation, and multi-store orders grouped by seller.

### Seller Tools
- Seller store application flow (`/become-a-seller`) requiring admin approval before selling.
- Approved sellers can manage their own products, store profile, orders, courier settings, and review replies strictly scoped to their store.

### Administrator Tools
- Platform overview with metrics for products, orders, stores, reviews, order volume, and recent activity.
- Approve, reject, or suspend seller stores (rejecting or suspending an approved store demotes the owner from `SELLER`).
- Moderate platform products, orders, and reviews.
- Customize storefront branding and contact details, and manage platform courier settings.

### Platform & Security
- Responsive light/dark UI for storefront and dashboards.
- Cloudinary uploads for product images, store logos, and account images where enabled.
- Role- and ownership-enforced API handlers (hiding UI links is not the security boundary).
- Centralized JSON API response envelope (`success`, `statusCode`, `message`, and `data` on success).
- Read-only demo account support via `npm run demo-user` (development only).
- Courier dispatch integration hooks for Pathao and Steadfast.

## Tech Stack
- **Framework & UI:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, DaisyUI, Redux Toolkit
- **Auth:** NextAuth.js & custom JWT cookies
- **Database & ORM:** PostgreSQL, Prisma 7 (`pg` driver adapter)
- **Media & Charts:** Cloudinary, Recharts

## Roles & Access Control

| Role | Provisioning | Capabilities |
| --- | --- | --- |
| `USER` | Default on public registration | Browse storefront, manage cart/addresses, place orders, apply for a store |
| `SELLER` | Promoted on admin store approval | Manage own products, store profile, own orders, review replies, store courier settings |
| `ADMIN` | Trusted DB/admin provisioning only | Full platform management across users, stores, products, orders, reviews, site & courier settings |

- Unauthenticated requests to `/dashboard/*` redirect to `/login`.
- Proxy/middleware blocks demo accounts from mutating non-auth API data; API routes also verify role and ownership independently.

## Routes

### Storefront
| Route | Purpose |
| --- | --- |
| `/` | Homepage, featured/popular products, deals, and categories |
| `/products` | Searchable, filterable, paginated catalog |
| `/products/[slug]` | Product details, gallery, specs, and reviews |
| `/categories` | Category directory |
| `/new-products` | Recently added products |
| `/hot-deals` | In-stock products discounted below original price |
| `/store` | Search and browse approved seller stores |
| `/store/[slug]` | Public catalog for an approved seller |
| `/cart` | Guest or signed-in shopping cart |
| `/checkout` | Guest or account checkout |
| `/checkout/order-confirm/[id]` | Order confirmation page |
| `/contact` | Contact page |
| `/become-a-seller` | Seller application form |

### Authentication
| Route | Purpose |
| --- | --- |
| `/login` | Email/password login and Google OAuth |
| `/register` | Customer account registration |

### Dashboard
| Route | Access | Purpose |
| --- | --- | --- |
| `/dashboard` | Signed-in (`USER`, `SELLER`, `ADMIN`) | Role-based overview |
| `/dashboard/profile` | Signed-in (`USER`, `SELLER`, `ADMIN`) | Account profile |
| `/dashboard/products` | `ADMIN`, `SELLER` | Platform catalog or own-store products |
| `/dashboard/products/add-products` | `ADMIN`, approved `SELLER` | Create a product |
| `/dashboard/products/category` | Signed-in | Placeholder page |
| `/dashboard/orders` | `ADMIN`, `SELLER` | Order management and fulfillment |
| `/dashboard/reviews` | `ADMIN`, `SELLER` | Review moderation and replies |
| `/dashboard/sellers` | `ADMIN` | Store applications and approvals |
| `/dashboard/site-settings` | `ADMIN` | Storefront branding & contact customizer |
| `/dashboard/settings/courier` | `ADMIN`, `SELLER` | Platform or store courier configuration |
| `/dashboard/store-profile` | `SELLER` | Own store profile |

### API Routes
| Endpoint(s) | Methods | Access |
| --- | --- | --- |
| `/api/auth/[...nextauth]` | `GET`, `POST` | NextAuth & Google OAuth |
| `/api/auth/login`, `/api/auth/register`, `/api/auth/logout`, `/api/auth/refresh`, `/api/auth/demo-login` | `POST` | Auth lifecycle |
| `/api/auth/me` | `GET` | Authenticated user |
| `/api/products` | `GET`, `POST` | Public read; `ADMIN` or approved `SELLER` create |
| `/api/products/[id]` | `GET`, `PATCH`, `DELETE` | Public read; `ADMIN` or owning approved `SELLER` |
| `/api/products/categories` | `GET`, `POST` | Public read; `ADMIN` create |
| `/api/products/[id]/reviews` | `GET`, `POST` | Public read; authenticated create |
| `/api/reviews/[reviewId]/replies` | `POST` | `ADMIN` or eligible `SELLER` |
| `/api/reviews/[reviewId]`, `/api/reviews/replies/[replyId]` | `DELETE` | Owner or `ADMIN` |
| `/api/cart` | `GET`, `POST`, `PATCH`, `DELETE` | Account cart / guest product lookup |
| `/api/orders` | `GET`, `POST` | Guest/account checkout; `ADMIN`/`SELLER` list |
| `/api/orders/[id]` | `PATCH` | `ADMIN` or owning `SELLER` |
| `/api/orders/[id]/dispatch` | `POST` | `ADMIN` or owning `SELLER` courier dispatch |
| `/api/addresses`, `/api/addresses/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Authenticated owner |
| `/api/stores/apply` | `POST` | Authenticated seller application |
| `/api/stores/profile` | `PATCH` | Approved `SELLER` |
| `/api/admin/stores/[id]/status` | `PATCH` | `ADMIN` |
| `/api/site-settings` | `GET` | Public |
| `/api/admin/site-settings` | `GET`, `PUT` | `ADMIN` |
| `/api/settings/courier` | `GET`, `PUT` | `ADMIN` / `SELLER` |
| `/api/courier/pathao/locations` | `GET` | Authenticated `ADMIN` / `SELLER` |
| `/api/users` | `GET`, `POST` | `ADMIN` list; public register defaults to `USER` |
| `/api/users/[id]` | `GET`, `PATCH` | Owner or `ADMIN` |
| `/api/device-info`, `/api/test` | `GET` | Utility / health check |

## Local Setup

### Prerequisites
- Node.js 20.9+ and npm
- PostgreSQL database
- Google Cloud OAuth credentials (if enabling Google sign-in)

### 1. Install dependencies
```bash
git clone https://github.com/MahialamDev/click-mart.git
cd click-mart
npm install
```

### 2. Configure environment variables
Create a root-level `.env` file beside `package.json`:

```env
# Required
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/clickmart?schema=public"
ACCESS_TOKEN_SECRET="replace-with-a-long-random-secret"
REFRESH_TOKEN_SECRET="replace-with-a-different-long-random-secret"
AUTH_SECRET="replace-with-a-long-random-secret"

# Google OAuth (required for Google sign-in)
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Courier credential encryption (32-byte hex or base64)
COURIER_ENCRYPTION_KEY="replace-with-32-byte-hex-or-base64-key"

# Optional: Cloudinary image uploads
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=""
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=""

# Optional: NextAuth / Origin
NEXTAUTH_URL="http://localhost:3000"
APP_URL=""

# Optional: Public contact & social links
NEXT_PUBLIC_SUPPORT_PHONE=""
NEXT_PUBLIC_SUPPORT_EMAIL=""
NEXT_PUBLIC_STORE_ADDRESS=""
NEXT_PUBLIC_FACEBOOK_URL=""
NEXT_PUBLIC_TWITTER_URL=""
NEXT_PUBLIC_INSTAGRAM_URL=""
NEXT_PUBLIC_LINKEDIN_URL=""
NEXT_PUBLIC_NEWSLETTER_ENDPOINT=""

# Optional: Local product seeding only (do not expose publicly)
SEED_ACCESS_TOKEN=""
SEED_REFRESH_TOKEN=""
```

Generate secrets with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### Environment Variable Reference

| Variable | Required? | Used for |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection for Prisma and the application |
| `ACCESS_TOKEN_SECRET` | Yes | Signing and verifying custom access tokens |
| `REFRESH_TOKEN_SECRET` | Yes | Signing and verifying custom refresh tokens |
| `AUTH_SECRET` or `NEXTAUTH_SECRET` | Yes for NextAuth | NextAuth secret; `NEXTAUTH_SECRET` takes precedence if both are set |
| `GOOGLE_CLIENT_ID` | For Google sign-in | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | For Google sign-in | Google OAuth client secret |
| `COURIER_ENCRYPTION_KEY` | For courier credentials | Stable hex- or base64-encoded 32-byte key |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name for image uploads |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Optional | Cloudinary unsigned upload preset |
| `NEXTAUTH_URL` | Recommended in prod | Canonical app URL, e.g. `http://localhost:3000` locally |
| `NEXT_PUBLIC_SUPPORT_PHONE` | Optional | Public support phone |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Optional | Public support email |
| `NEXT_PUBLIC_STORE_ADDRESS` | Optional | Public store address |
| `NEXT_PUBLIC_FACEBOOK_URL` | Optional | Public Facebook link |
| `NEXT_PUBLIC_TWITTER_URL` | Optional | Public Twitter link |
| `NEXT_PUBLIC_INSTAGRAM_URL` | Optional | Public Instagram link |
| `NEXT_PUBLIC_LINKEDIN_URL` | Optional | Public LinkedIn link |
| `NEXT_PUBLIC_NEWSLETTER_ENDPOINT` | Optional | Newsletter POST endpoint (UI hidden when unset) |
| `APP_URL` | Optional | Server-side API origin fallback outside Vercel production |
| `VERCEL_URL`, `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_ENV` | Platform-supplied | Vercel system variables for production server-side requests |
| `SEED_ACCESS_TOKEN`, `SEED_REFRESH_TOKEN` | Local seeding only | Tokens used by `npm run seed:products` |
| `NODE_ENV` | Runtime-supplied | Controls production cookie/security and logging behavior |

> `NEXT_PUBLIC_*` values are bundled into client-side code. Never store passwords, private keys, or secrets in them.

Google OAuth callback URLs:
- Local: `http://localhost:3000/api/auth/callback/google` (origin: `http://localhost:3000`)
- Production: `https://<your-domain>/api/auth/callback/google`

### 3. Push schema & run
```bash
npx prisma generate
npx prisma db push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Commands
```bash
npm run dev           # Start dev server
npm run build         # Production build
npm run lint          # ESLint
npx tsc --noEmit      # TypeScript check
npx prisma generate   # Generate Prisma Client
npx prisma db push    # Sync schema to DB
npx prisma studio     # Open Prisma Studio
npm run demo-user     # Seed local read-only demo accounts
npm run seed:products # Optional local product seeding (requires seed tokens & Cloudinary)
```

## Deployment & Important Notes
- **Vercel:** Add the `.env` variables above in Vercel Project Settings (`.env*` files are not uploaded).
- **Docker:** `compose.yml` uses `.env.production` and runs Next.js standalone output (`server.js`) on port `3000`:
  ```bash
  docker compose up --build
  ```
- **Standalone builds:** Do not use `next start` / `npm run start` with standalone output; run `node server.js`.
- **Payments:** No online payment gateway is wired up yet; `ONLINE` orders are not auto-marked as paid.
- **Shipping & Courier:** Fixed per-store delivery rates (Inside Dhaka: `৳70`, Outside Dhaka: `৳130`). Courier dispatch requires valid merchant credentials.