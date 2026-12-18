# ClickMart

ClickMart is a full-stack e-commerce application built with Next.js, TypeScript, PostgreSQL, Prisma, and Redux Toolkit. It includes a customer storefront, account authentication, shopping carts and checkout, plus seller and admin dashboards.

**Live demo:** [click-mart-bd.vercel.app](https://click-mart-bd.vercel.app/)

## Features

- Product browsing, search, categories, filters, and product reviews
- Email/password accounts and Google sign-in
- Guest and signed-in shopping carts and checkout
- Seller storefronts, product management, and order management
- Admin controls for sellers, site settings, and marketplace content
- Responsive layout with light and dark themes

## Tech stack

- Next.js 16 App Router, React 19, and TypeScript
- PostgreSQL with Prisma 7
- NextAuth.js and custom JWT cookies
- Redux Toolkit, Tailwind CSS 4, and DaisyUI
- Cloudinary for product and store image uploads

## Run locally

### Requirements

- Node.js 20.9 or newer and npm
- A PostgreSQL database (local or hosted)
- Google OAuth credentials for Google sign-in; optional for other local development

### 1. Get the code and install dependencies

```bash
git clone https://github.com/MahialamDev/click-mart.git
cd click-mart
npm install
```

### 2. Configure environment variables

Create a **root-level `.env`** file beside `package.json`. The same file is read by Next.js and the Prisma CLI, so a separate environment file is not needed for local development. Local `.env*` files are excluded from Vercel deployments; configure production values in the Vercel project's Environment Variables settings instead.

```env
# PostgreSQL connection. Create this database before running Prisma.
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/clickmart?schema=public"

# Required by the custom email/password authentication and JWT cookies.
ACCESS_TOKEN_SECRET="replace-with-a-long-random-secret"
REFRESH_TOKEN_SECRET="replace-with-a-different-long-random-secret"

# NextAuth secret. AUTH_SECRET is also accepted as a legacy alias.
AUTH_SECRET="replace-with-a-long-random-secret"

# Required to use Google sign-in. See the Google OAuth section below.
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Optional: set these to enable product/store image uploads.
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=""
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=""
```

Generate a strong random secret for each secret value; do not reuse production credentials. For example, run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` in a terminal and use a newly generated value for each secret. Keep `.env` private and never commit or share it.

#### Environment variable reference

| Variable | Required? | Used for |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection for Prisma and the application |
| `ACCESS_TOKEN_SECRET` | Yes | Signing and verifying custom access tokens |
| `REFRESH_TOKEN_SECRET` | Yes | Signing and verifying custom refresh tokens |
| `AUTH_SECRET` or `NEXTAUTH_SECRET` | Yes for NextAuth | NextAuth secret; `NEXTAUTH_SECRET` takes precedence if both are set |
| `GOOGLE_CLIENT_ID` | For Google sign-in | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | For Google sign-in | Google OAuth client secret |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name for image uploads |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Optional | Cloudinary unsigned upload preset |
| `NEXTAUTH_URL` | Optional locally | Canonical app URL; use `http://localhost:3000` if needed |
| `COURIER_ENCRYPTION_KEY` | Optional | For courier settings: stable hex- or base64-encoded key representing exactly 32 bytes |
| `NEXT_PUBLIC_SUPPORT_PHONE` | Optional | Contact phone shown by site configuration |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Optional | Contact email shown by site configuration |
| `NEXT_PUBLIC_STORE_ADDRESS` | Optional | Store address shown by site configuration |
| `NEXT_PUBLIC_FACEBOOK_URL` | Optional | Facebook link |
| `NEXT_PUBLIC_TWITTER_URL` | Optional | Twitter link |
| `NEXT_PUBLIC_INSTAGRAM_URL` | Optional | Instagram link |
| `NEXT_PUBLIC_LINKEDIN_URL` | Optional | LinkedIn link |
| `NEXT_PUBLIC_NEWSLETTER_ENDPOINT` | Optional | Newsletter form endpoint |
| `APP_URL` | Optional | Application origin for server-side API requests |
| `SEED_ACCESS_TOKEN` | Optional | Access token used by the product seed script |
| `SEED_REFRESH_TOKEN` | Optional | Refresh token used by the product seed script |

`NEXT_PUBLIC_*` values are included in browser code. Do not put passwords, API secrets, or other private credentials in them. `VERCEL_URL` and `NODE_ENV` are normally supplied by the hosting platform or runtime.

#### Google OAuth setup

Create an OAuth 2.0 Web application credential in Google Cloud Console. Add `http://localhost:3000` as an authorized JavaScript origin and `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI. Put the resulting client ID and secret in `.env`.

#### Cloudinary image uploads

Create a Cloudinary unsigned upload preset and set its cloud name and preset name in the two `NEXT_PUBLIC_CLOUDINARY_*` variables. These settings are only needed for features that upload images; browsing the app does not require Cloudinary.

### 3. Prepare the database

Make sure the PostgreSQL database named in `DATABASE_URL` exists, then generate the Prisma Client and synchronize the local database schema:

```bash
npx prisma generate
npx prisma db push
```

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Useful commands

```bash
npm run dev       # Start the local development server
npm run lint      # Run ESLint
npm run build     # Build the production app
npm run start     # Serve a production build
npx prisma studio # Open Prisma Studio
```

The optional product seeding script is `npm run seed:products`. It needs a running local app, a suitable admin access/refresh token in `SEED_ACCESS_TOKEN` and `SEED_REFRESH_TOKEN`, Cloudinary settings, and the seed data files.

## Environment files

- **Local development:** use the root `.env` file described above. It is ignored by Git.
- **Docker/production:** `compose.yml` reads a root `.env.production` file. Create it separately and provide the deployment's database URL, authentication secrets, and any integrations you enable. Do not use real production credentials in local development or commit this file.

Only create `.env.production` when running the Docker Compose deployment; it is not required to run the project locally. Configure production secrets through your hosting provider's secret/environment settings when not using Compose.
