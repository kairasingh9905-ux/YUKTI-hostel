# Antigravity prompts
Put README.md, AGENTS.md and tracker.xml in an empty folder, open it in Antigravity, use Planning mode, and send one prompt at a time.

## 0. Planning
Read README.md, AGENTS.md and tracker.xml. Do not write code. Produce an implementation plan for the monorepo: folder structure, database tables, RLS policy for each table, page list per app and phase order. List anything unclear as questions.

## 1. Monorepo and database
Do phase P1. Set up pnpm workspaces, Turborepo, the four Next.js apps, shared packages and multi-zone rewrites. Write migrations with RLS for profiles, hostels, rooms, allocations, room_preferences, complaints, fees, payments, documents, leave_applications, meals, meal_responses, mess_feedback, waste_logs, notifications, renewals, clearances, audit_logs. Write `pnpm seed` for the demo users in README.md. Add tests proving one student cannot read another's rows.

## 2. Registration and login
Do phase P2. In apps/web build /register (name, roll number, email, phone, course, branch, year, password) with email confirmation and unique roll numbers. New accounts are pending. Build /login accepting email or roll number, resolving roll numbers on the server, with one generic error and rate limiting. Redirect by role and status. Add logout and forgot password.

## 3. Account approval and student basics
Do phase P3. In apps/warden build a pending accounts list with approve and reject (with reason). In apps/student build the status page, Dashboard, My Profile, My Hostel (queries and complaints), My Room (preferences and roommate) and Notifications.

## 4. Documents, leave, payments
Do phase P4. Private document upload. Leave form with dates, reason and optional attachment; it is only submitted, with no approval step. Dues, completed transactions and printable receipts. No online payment. apps/payments is a "coming soon" page.

## 5. Mess
Do phase P5. Students mark whether they will eat each meal before the cutoff (breakfast 9 pm previous day, lunch 9 am, dinner 3 pm, India time). Wardens see headcounts and non-responses. Add complaints, quality ratings and a daily food waste entry in kg.

## 6. Warden
Do phase P6. Dashboard, student search and details, room requests, read-only leave list with attachments, complaint replies, offline payment records, receipt sharing, notifications and audit log.

## 7. Renewal and clearance
Do phase P7. Hostel renewal request and approval. Final clearance checklist signed off by the warden.

## 8. Hardening and deploy
Do phase P8. Review every RLS policy and Server Action, add security headers, run pnpm audit, check mobile layout and Lighthouse, test all flows across the four apps, then walk me through deploying four Vercel projects.
