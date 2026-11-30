# VELORA — Premium AI-Powered Streetwear E-Commerce Platform

A complete, production-grade streetwear e-commerce platform with a premium editorial storefront,
variant-level inventory management, transactional checkout, customer authentication, an admin
dashboard, and an **inventory-aware AI shopping assistant** that answers only from verified
database stock — never hallucinated product data.

---

## Quick Start

```bash
# 1. Install dependencies
bun install

# 2. Configure environment (see Environment Variables below)
cp .env.example .env    # then edit .env and set JWT_SECRET

# 3. Create the database schema
bun run db:push

# 4. Add only the explicitly marked demo products and inventory
npm run db:seed-demo

# 5. Start the development server
bun run dev             # http://localhost:3000
```

## Demo Accounts (seeded)

| Role     | Email                | Password   |
| -------- | -------------------- | ---------- |
| Admin    | `admin@velora.store` | `Admin123!` |
| Customer | `demo@velora.store`  | `Demo123!`  |

Admin dashboard: sign in as admin, then open `/#/admin` (also linked in the account menu).
These credentials are for local demos only; rotate or remove the seeded accounts before public deployment.

## Environment Variables

Production secrets are provided through environment variables, not source code. Use these files
to configure the application:

### `.env` (local values; do not commit)

| Variable       | Value / Placeholder                                                       |
| -------------- | ------------------------------------------------------------------------- |
| `DATABASE_URL` | `file:../db/custom.db` (SQLite path relative to `prisma/schema.prisma`)  |
| `JWT_SECRET`   | Your long random string (min 32 chars); required in production           |
| `AI_SERVICE_URL` | `http://127.0.0.1:8000` (local model service)                          |

### `.env.example` (committed template with placeholders)

| Variable       | Placeholder                                              |
| -------------- | -------------------------------------------------------- |
| `DATABASE_URL` | `file:../db/custom.db`                                   |
| `JWT_SECRET`   | `replace_with_your_long_random_secret_min_32_chars`      |
| `AI_SERVICE_URL` | `http://127.0.0.1:8000`                                |

To rotate the secret, change `JWT_SECRET` in `.env` and restart the server. `.gitignore` ignores
`.env*` except `.env.example`; this does not untrack files that were already committed or erase
older versions from Git history.
The standalone build excludes environment files. `npm run start` loads the project-root env files
for local use; deployments should provide secrets and service URLs through their host environment.

The existing full seed script (`prisma/seed.ts`) resets tables and is not suitable for adding
inventory to an existing database. Use `npm run db:seed-demo`; it upserts only the `[DEMO]`
products, variants, and inventory and does not delete or alter users, orders, or unrelated products.

---

## Technology Stack

This build targets the sandbox runtime, which runs **Next.js 16 (App Router) + TypeScript**:

| Layer      | Implementation                                                                              |
| ---------- | ------------------------------------------------------------------------------------------- |
| Frontend   | Next.js 16 + React 19 + Tailwind CSS 4 + shadcn/ui + Framer Motion (lightweight use)        |
| Backend    | Next.js Route Handlers (REST API, Node runtime) — same role as the FastAPI layer in the spec |
| ORM / DB   | Prisma + SQLite (schema is 1:1 portable to PostgreSQL — see note below)                     |
| Auth       | JWT (jose, HS256) in httpOnly cookies + bcrypt password hashing + role-based authorization  |
| Validation | zod schemas on every mutating endpoint (Pydantic-equivalent)                                 |
| AI         | Official Hugging Face `Qwen/Qwen3-1.7B` via a local Python/Transformers service (CPU-only) |
| State      | Zustand (auth/session) + TanStack Query (server state)                                       |

### PostgreSQL / local model note (for local deployment)

The data layer was written against Prisma with an integer-cents price policy and standard
relations, so switching to PostgreSQL is a datasource change only:

```prisma
datasource db {
  provider = "postgresql"   // change + set DATABASE_URL, then `prisma db push`
  url      = env("DATABASE_URL")
}
```

The chatbot backend (`src/lib/ai/`) keeps a two-stage, database-grounded agent loop:
tool decision and grounded composition. It connects to the local FastAPI service at
`AI_SERVICE_URL` and never sends database credentials or arbitrary database access to Qwen.
The tool functions, grounding prompts, deterministic fallback parser, and rate limiting remain
unchanged. If the local model is unreachable, the chatbot automatically falls back to the
deterministic intent parser and still answers from verified inventory (marked `degraded`).

---

## The AI Shopping Assistant (most important feature)

Architecture — the LLM never touches the database:

```
Customer message
  -> POST /api/chat
  -> Stage 1: LLM decides which backend tool to call (strict JSON protocol)
  -> Backend executes the tool against the real database
  -> Verified inventory results (Prisma queries)
  -> Stage 2: LLM composes the answer using ONLY the verified results
  -> Customer response + product cards
```

Backend tools (all real database lookups, `src/lib/ai/tools.ts`):

- `search_products` — keyword/category/color/size/budget search
- `get_product_details` — full verified product record
- `check_inventory` — exact color+size stock, with in-stock alternatives on sell-outs
- `get_available_sizes` / `get_available_colors`
- `get_product_price` — verified price + active discount
- `recommend_products` — in-stock-only recommendations

Anti-hallucination guarantees:

1. The model cannot query the database — it only requests tools.
2. Guardrail: if the model answers a product question without calling a tool, the backend forces
   a verified `search_products` call and re-composes from its results.
3. If the LLM is offline, a deterministic parser runs the same tools and returns templated
   results — the assistant never invents stock.
4. System prompt (verbatim policy) forbids invented products/prices/sizes/colors/stock.
5. Widget: floating panel with welcome message, suggested questions, typing indicator,
   session history, clear-chat, error handling, product cards that navigate to the product
   page, and a full-width mobile layout.

## Database Schema (Prisma — SQLite, PostgreSQL-portable)

- `User` — customers + admins (bcrypt hashes, server-assigned roles)
- `Address` — customer shipping addresses
- `Category` — product categories
- `Product` — catalog items; **prices stored as integer cents** (fixed precision)
- `ProductImage` — ordered image list per product
- `ProductVariant` — the color level of a product
- `InventoryItem` — the size level: **one row per color x size, each with its own SKU and stock**
- `Cart` / `CartItem` — guest (cookie) and account carts, merged on login
- `Order` / `OrderItem` — orders with full snapshots (survive product deletion)
- `Review` — product reviews (one per user per product, upserted)
- `ContactMessage` / `Subscriber` — contact form + newsletter storage

### Inventory safety

- Add-to-cart and checkout both validate live stock; quantities are capped at 10.
- Checkout runs in a single Prisma transaction with a **conditional decrement**
  (`UPDATE ... WHERE stock >= qty`) — concurrent orders can never oversell.
- Admin cancellations restock inventory automatically; un-cancelling re-validates stock.

## API Endpoints

```
Public
  GET  /api/products?q=&category=&gender=&color=&size=&minPrice=&maxPrice=&sort=&page=
  GET  /api/products/:slug            GET  /api/products/:slug/related
  GET  /api/products/:slug/reviews    POST /api/products/:slug/reviews        (auth)
  GET  /api/categories                GET  /api/home
  GET  /api/facets                    GET  /api/orders/track?number=&email=
  POST /api/auth/register             POST /api/auth/login
  POST /api/newsletter                POST /api/contact
  POST /api/chat                      (rate-limited AI assistant)

Cart (guest cookie or session)
  GET  /api/cart                      POST /api/cart/items
  PATCH/DELETE /api/cart/items/:id

Account (JWT)
  GET/PUT  /api/account               GET/POST /api/account/addresses
  PUT/DELETE /api/account/addresses/:id
  GET  /api/orders                    POST /api/orders     (transactional checkout)
  GET  /api/orders/:id                (ownership enforced)

Admin (JWT + role=ADMIN, verified server-side)
  GET  /api/admin/stats
  GET/POST /api/admin/products        PUT/DELETE /api/admin/products/:id
  POST /api/admin/products/:id/variants
  PUT  /api/admin/inventory           GET /api/admin/orders
  PATCH /api/admin/orders/:id         (cancel restocks)
  GET/POST /api/admin/categories      PUT/DELETE /api/admin/categories/:id
  POST /api/admin/upload              (multipart image upload)
```

## Security

- bcrypt password hashing; JWT (HS256, 7-day) in httpOnly, sameSite=lax cookies
- Roles decided server-side only; every admin route re-verifies `requireAdmin()`
- Order ownership checks return 404 (no existence leaks); no cross-customer data exposure
- zod validation on all inputs; parameterized Prisma queries (no SQL injection surface)
- In-memory sliding-window rate limits on login/register (10/15m), chat (30/5m), tracking
  (20/min), reviews (10/10m), contact (5/15m), newsletter (10/15m)
- Generic error messages client-side; details logged server-side only
- `.env` git-ignored; no secrets in client code (AI SDK used backend-only)

## Project Structure

```
prisma/schema.prisma        Database schema
prisma/seed.ts              Demo catalog seed (products, variants, stock, reviews, orders)
src/app/page.tsx            SPA shell (hash router: #/shop, #/product/:slug, #/admin, ...)
src/app/layout.tsx          Fonts (Archivo display + Inter body), metadata
src/app/globals.css         Design tokens (dark streetwear theme), marquee, scrollbar
src/app/api/**              REST API route handlers
src/lib/                    auth, rate-limit, api helpers, serializers, constants, types
src/lib/services/           catalog + cart business logic (separate from routes)
src/lib/ai/                 agent.ts (LLM loop) + tools.ts (verified DB tools)
src/hooks/api.ts            TanStack Query hooks for the storefront
src/components/velora/      header, footer, home, shop, product, cart, checkout,
                            auth, account, pages, chat-widget, ui-bits, admin/*
public/images/              Generated brand imagery (26 assets + MANIFEST.json)
```

## Implemented Features

- Catalog browsing, filtering (category/color/size/price/gender), sorting, pagination, search
- Variant-level selection with per-size SKU display and live stock hints ("Only 2 left")
- Guest + account carts; guest cart merges into the account on login
- Transactional checkout with stock re-validation; order numbers `VLR-YYYY-NNNN`
- Registration/login/logout; order history with status timelines; public order tracking
- Admin dashboard: revenue stats, product CRUD with variant builder + image upload, bulk
  inventory editing, order status management (cancel restocks), category CRUD
- AI assistant routes product and inventory questions through backend database tools; live Qwen
  inference requires the separate local model service, with a verified-data fallback when offline
- Responsive storefront layouts for mobile and desktop

## Notes

- Payment is intentionally Cash on Delivery only (clearly labeled development checkout); no
  fake card processing is simulated.
- Node regression tests are in `tests/`; Python request-schema tests are in
  `ai-service/tests/`. These do not download or load Qwen. Test live inference separately after
  starting the local model service and confirming its `/health` endpoint reports `ok`.
- Demo data is clearly identified: the seed script inserts the catalog, users, and three
  historical orders (VLR-2025-0001..0003).
