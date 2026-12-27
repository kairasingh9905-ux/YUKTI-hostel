import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { redirectPathForProfile, type ProfileAccess } from "@yukti/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
    if (hasAuthCookie) {
      const supabase = await createSupabaseServerClient();
      const { data: claimsData } = await supabase.auth.getClaims();
      const userId = claimsData?.claims?.sub;
      if (userId) {
        const { data: profile } = await supabase.from("profiles").select("id, role, status").eq("id", userId).maybeSingle<ProfileAccess>();
        if (profile) redirect(redirectPathForProfile(profile));
      }
    }
  }
  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-14">
    <div className="pointer-events-none absolute -left-32 top-[-8rem] h-[28rem] w-[28rem] rounded-full border-[1px] border-teal-900/10"/><div className="pointer-events-none absolute -right-32 bottom-[-12rem] h-[35rem] w-[35rem] rounded-full bg-[#c8ed79]/20 blur-3xl"/>
    <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_30px_100px_rgba(20,43,59,.12)] md:grid-cols-[1.1fr_.9fr]">
      <section className="relative flex min-h-[430px] flex-col justify-between overflow-hidden bg-[#123747] p-8 text-white sm:p-12">
        <div className="absolute -right-20 top-20 h-72 w-72 rounded-full border-[48px] border-white/[.045]"/><div className="absolute bottom-[-80px] right-[-20px] h-64 w-64 rounded-full bg-teal-400/10 blur-2xl"/>
        <div className="relative flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#c8ed79] text-xl font-black text-[#173342]">Y</span><span><span className="block text-lg font-extrabold tracking-tight">Yukti AI</span><span className="block text-[9px] uppercase tracking-[.2em] text-slate-300">Hostel management</span></span></div>
        <div className="relative"><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#c8ed79]">MMMUT · Gorakhpur</p><h1 className="mt-4 max-w-md text-4xl font-extrabold leading-[1.08] tracking-[-.055em] sm:text-5xl">A better way to manage <span className="text-[#c8ed79]">hostel life.</span></h1><p className="mt-5 max-w-sm text-sm leading-7 text-slate-300">One connected space for student services, hostel requests and administration.</p></div>
        <p className="relative text-[10px] font-medium tracking-wide text-slate-400">STUDENT PORTAL <span className="mx-2 text-[#c8ed79]">•</span> WARDEN CONSOLE</p>
      </section>
      <section className="flex flex-col justify-center p-8 sm:p-12"><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-teal-700">Welcome to your campus</p><h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">Your hostel, organised.</h2><p className="mt-2 text-sm leading-6 text-slate-500">Sign in to continue or create a student account to get started.</p>
        <div className="mt-8 grid gap-3"><a href="/login" className="rounded-xl bg-[#087e80] px-5 py-3.5 text-center text-sm font-bold text-white shadow-lg shadow-teal-900/15 hover:-translate-y-0.5 hover:bg-[#066568]">Sign in to portal <span className="ml-2">↗</span></a><a href="/register" className="rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-center text-sm font-bold text-slate-800 hover:border-teal-600 hover:bg-teal-50/40">Register as a student</a></div>
        <div className="mt-8 border-t border-slate-100 pt-5 text-xs leading-6 text-slate-400">Secure campus access · Student accounts are reviewed by hostel administration.</div>
      </section>
    </div>
  </main>;
}
