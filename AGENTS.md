# Agent rules for Yukti AI

## Workflow
- Read `README.md` and `tracker.xml` before any work.
- Do one phase at a time. Show a plan and wait for approval before writing code.
- After each task, update its status in `tracker.xml` (todo, in-progress, review, done) and add a log entry.
- Mark a task done only after `npm run lint` and `npm run build` pass and its acceptance check works.
- Do not add features or libraries that were not asked for without asking first.

## Stack
- Next.js 16.5.3 or a newer patched 16.x, App Router, TypeScript strict, Tailwind.
- Request interception goes in `proxy.ts`, not `middleware.ts`.
- Supabase with `@supabase/ssr`, using publishable and secret keys.

## Structure
- pnpm workspaces with Turborepo: `apps/web`, `apps/student`, `apps/warden`, `apps/payments`, `packages/db`, `packages/ui`, `packages/config`, `supabase/`.
- Apps never import from each other. Share only through `packages/`.
- Next.js multi-zones: `web` rewrites to the other apps. Student, warden and payments each set their own `assetPrefix`, keep pages under their own path, and set `serverActions.allowedOrigins`.
- Links between apps use `<a>`, not `<Link>`.
- Each app has its own `proxy.ts` and does its own auth checks.
- Gate Pass is out of scope until asked.

## Security (mandatory)
- Enable Row Level Security on every table, with policies in the same migration.
- Sign-up always creates a `student` with status `pending`, set by a database trigger. Only a warden can approve or reject. Pending and rejected users see only their status page, enforced by RLS too.
- Leave applications are submit only: no approve, reject or edit. Wardens can only read them.
- Roles live in `profiles.role`. Never trust `user_metadata` or client input for roles.
- Students read only their own rows and cannot change role, roll number, room allotment, dues or account status.
- Check identity with `getClaims()` and check role inside every Server Action and Route Handler. The proxy alone is not protection.
- Validate all input with Zod on the server.
- The secret key is used only in server code of `web` and `warden`, and in seeding.
- Login errors must be generic. Rate limit login and registration in the database, not in server memory.
- Storage buckets are private. Use short-lived signed URLs. Allow PDF, JPG, PNG up to 5 MB.
- Upload files from the browser straight to Storage using signed upload URLs.
- Never commit secrets.

## Performance
- Server Components by default; `"use client"` only for interaction.
- Select only needed columns, paginate lists, index foreign keys and filter columns.
- Never cache one user's data for another.

## UI
- Mobile first, accessible labels, loading, empty and error states on every page.


## Upgrade Notes (Six Roles, complaint-photos, Realtime)
- Six roles: `student`, `warden`, `mess_manager`, `guard`, `accountant`, `admin`. Existing `student` and `warden` accounts remain unchanged.
- Only `admin` or a server-side `service_role` process can assign or change `profiles.role` (enforced by `private.guard_profile_protected_columns()`).
- Private bucket `complaint-photos` allows `image/jpeg`, `image/png`, `image/webp` up to 5 MB; students own `{uid}/*` and staff view via short-lived signed URLs.
- In-app notifications use Supabase Realtime (`public.notifications`), filtered strictly by RLS and `recipient_id=eq.<userId>`.
- Keep Supabase JS + RLS; do not add Prisma or Auth.js.
