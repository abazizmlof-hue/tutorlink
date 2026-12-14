# TutorLink – Educational Teacher Directory & Subscription Platform (Algeria)

TutorLink connects private tutors with students and parents across all 58 Algerian wilayas, with unified authentication, manual payment verification, automatic subscription expiration, teacher scheduling, verified student reviews, and a dedicated Owner Dashboard.

## Tech Stack
- **Frontend & Backend:** Next.js 16 (App Router, TypeScript, Tailwind CSS v4)
- **Database:** Prisma ORM + SQLite (`prisma/dev.db`, PostgreSQL/Supabase ready via `DATABASE_URL`)
- **Authentication:** Signed HTTP-only JWT (`jose`) + `bcryptjs` + Google OAuth 2.0 + DB-backed RBAC (`OWNER`, `TEACHER`, `NORMAL_USER`)

## Setup & Running Locally
```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```
Open `http://localhost:3000`.

## Owner & Google OAuth Configuration
In `.env`:
```env
OWNER_EMAIL="your-personal-google-email@gmail.com"
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
```
After changing `OWNER_EMAIL`, re-run `npm run db:seed` so your email is securely assigned `role = OWNER` in the database. Signing in with Google using that email redirects directly to `/owner`.

## Seeded Demo Accounts
- **Owner:** `owner@tutorlink.dz` / `Owner@2026!`
- **Active Teacher (Monthly):** `bilal.abaziz@tutorlink.dz` / `Tutor@2026!`
- **Active Teacher (Yearly):** `sara.benali@tutorlink.dz` / `Tutor@2026!`
- **Expired Teacher (Hidden from Search):** `youssef.bouzid@tutorlink.dz` / `Tutor@2026!`
- **Normal User (Student):** `amina.student@tutorlink.dz` / `Tutor@2026!`
