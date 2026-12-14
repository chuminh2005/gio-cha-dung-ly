# Giò Chả Dũng Lý — Fullstack E-Commerce & Admin CMS

A production weight-based food e-commerce platform and integrated Admin CMS built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS v4**, deployed on **Vercel**.

🔗 **Live Demo:** https://gio-cha-dung-ly.vercel.app/

---

## ✨ Key Features

### Customer Storefront
- **Weight-based Ordering:** Flexible quantity/weight selection (0.5 kg – 2 kg+) with instant category filtering, ingredient details, and storage instructions.
- **Slide-over Cart & Checkout:** Responsive drawer supporting Cash on Delivery (COD), bank transfer, and vacuum-sealed shipping notes.
- **Self-Service Order Lookup:** Customers can track order status securely using their Order Code (`DL-YYMMDD-XXXX`) + phone number verification.

### Admin CMS (`/admin`)
- **Catalog & Media Management:** Create, edit, and update product pricing/availability with direct image uploads stored privately on **Vercel Blob** (served via `/api/media/[filename]`).
- **Order Lifecycle Management:** View incoming orders (newest first), update fulfillment statuses, and monitor order metrics.
- **Dynamic Email Configuration:** Configure SMTP (Nodemailer) or Resend credentials and send test emails directly from the admin panel.

---

## 🏗️ Technical & Security Highlights

- **11 RESTful API Route Handlers** cleanly separating public endpoints (`/api/storefront`, `/api/orders`, `/api/media/[filename]`) from protected admin endpoints (`/api/admin/*`).
- **Stateless Signed-Cookie Authentication:** Custom `HMAC-SHA256` signed session cookies (`dl_admin_session`, 7-day TTL) verified with constant-time `crypto.timingSafeEqual` for both admin passwords and signatures.
- **Server-Side Price Integrity:** `POST /api/orders` validates payloads and recalculates all line items and order subtotals directly from server catalog data to prevent client-side price tampering.
- **Dual-Mode Storage Abstraction (`src/lib/storage.ts`):** Uses `@vercel/blob` (`access: "private"`) in production when `BLOB_READ_WRITE_TOKEN` is configured, and automatically falls back to local filesystem storage (`.local-data/`) during local development.
- **Multi-Provider Order Notifications (`src/lib/email.ts`):** Supports both **Nodemailer (Gmail SMTP SSL)** and **Resend REST API**, plus email status callbacks.
- **Observability:** Emits custom operational metrics (`orders.created`, `orders.weight_kg`, `orders.email_notification`, `orders.duration_ms`) via `@vercel/functions`.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling & Icons | Tailwind CSS v4, Lucide React |
| Storage & Cloud | Vercel, `@vercel/blob`, `@vercel/functions` |
| Email Delivery | Nodemailer (SMTP), Resend REST API |

---

## 📂 Project Structure

```text
src/
├── app/
│   ├── admin/                  # Admin CMS page
│   ├── api/
│   │   ├── admin/              # auth, catalog, images, mail-config, orders, settings
│   │   ├── media/[filename]/   # Private Vercel Blob media proxy
│   │   ├── orders/             # Order creation, lookup & email-status callback
│   │   └── storefront/         # Public catalog & store settings
│   ├── layout.tsx
│   └── page.tsx
├── components/                 # StorefrontApp, ProductCard, CartCheckoutDrawer, OrderLookupSection, AdminDashboard
└── lib/                        # auth.ts, storage.ts, email.ts, defaults.ts, format.ts, types.ts
```

---

## 🚀 Getting Started Locally

```bash
# 1. Clone the repository
git clone https://github.com/chuminh2005/gio-cha-dung-ly.git
cd gio-cha-dung-ly

# 2. Install dependencies
npm install

# 3. Configure environment variables (.env.local)
# SESSION_SECRET=your-random-secret
# ADMIN_PASSWORD=your-admin-password
# BLOB_READ_WRITE_TOKEN=...        # Optional locally (auto-falls back to .local-data/)
# GMAIL_APP_PASSWORD=...           # Optional (or configure in /admin)
# RESEND_API_KEY=...               # Optional (or configure in /admin)

# 4. Run development server
npm run dev
```

Open `http://localhost:3000` for the storefront and `http://localhost:3000/admin` for the admin portal.

---

## 👤 Author
**Chu Đình Minh** — [Portfolio](https://chuminh-dev.vercel.app/) · [GitHub](https://github.com/chuminh2005)
