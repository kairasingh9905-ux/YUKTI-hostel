# Yukti AI
Hostel management web app for students and wardens of Madan Mohan Malaviya University of Technology (MMMUT), Gorakhpur.

## Stack
Next.js 16 (App Router, TypeScript, Tailwind) for frontend and backend, Supabase (Postgres, Auth, Storage), Vercel hosting.

## Apps (monorepo, one Vercel project each)
| App | Path | Local port | Contents |
|---|---|---|---|
| `apps/web` | `/`, `/login`, `/register` | 3000 | Login, student sign-up, routing to the other apps |
| `apps/student` | `/student` | 3001 | Dashboard, Profile, Hostel queries and complaints, Room and Roommate, Payments, Documents, Leave, Mess, Notifications, Renewal, Final Clearance |
| `apps/warden` | `/warden` | 3002 | Dashboard, account approvals, Students, Payments and receipts, Room requests, Leave (read only), Complaints, Mess, Notifications |
| `apps/payments` | `/payments` | 3003 | Placeholder for the payment gateway |

Shared code lives in `packages/db`, `packages/ui` and `packages/config`.

Users see one domain: `apps/web` rewrites `/student`, `/warden` and `/payments` to the other apps (Next.js multi-zones), so one login cookie works for all.

Gate Pass is postponed.

## Accounts
Students register themselves and stay `pending` until a warden approves them. Wardens are never created through sign-up.

## Setup
1. Install Node.js 22 or newer and pnpm.
2. Create a Supabase project (Mumbai region).
3. Copy each app's `.env.example` to `.env.local`:

| Variable | Apps |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | all |
| `SUPABASE_SECRET_KEY` (server only) | web, warden, seed script |
| `STUDENT_URL`, `WARDEN_URL`, `PAYMENTS_URL` | web |
| `APP_HOST` (public domain, for Server Actions) | student, warden, payments |

4. `pnpm install`
5. Apply the SQL in `supabase/migrations/`.
6. `pnpm seed`
7. `pnpm dev`, then open http://localhost:3000

## Demo logins (work only after `pnpm seed`)
| Role | Email | Roll no. | Password |
|---|---|---|---|
| Warden | warden@yukti.test | - | YuktiWarden#2026 |
| Student (approved) | aarav@yukti.test | YK2026001 | YuktiStudent#2026 |
| Student (approved) | diya@yukti.test | YK2026002 | YuktiStudent#2026 |
| Student (pending) | kabir@yukti.test | YK2026003 | YuktiStudent#2026 |

These passwords are public. Use them only on a demo database with fake data.

## Deploy
1. Push to GitHub. Confirm no `.env.local` is committed.
2. In Vercel, import the same repository four times, setting Root Directory to each app.
3. Deploy student, warden and payments first. Put their URLs into the web app's variables, then deploy web.
4. Set `APP_HOST` in the other three to the web app's domain and redeploy them.
5. Set the function region to `bom1` (Mumbai).
6. In Supabase Auth, keep sign-ups and email confirmation on, set the Site URL to the web app, and add your own SMTP provider before real students register.


## Six Roles & Realtime Upgrades
- Supported roles: `student`, `warden`, `mess_manager`, `guard`, `accountant`, `admin`. Only an `admin` (via `/warden/roles`) or server-side script can assign roles.
- Private Storage buckets: `student-documents`, `payment-receipts`, and `complaint-photos` (images up to 5 MB, short-lived signed URLs).
- In-app notifications support Supabase Realtime updates scoped to the signed-in user.
