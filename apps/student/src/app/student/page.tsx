import { Badge } from "@yukti/ui";
import { requireApprovedStudent } from "@/lib/auth";

export default async function StudentDashboardPage() {
  const { userId, supabase } = await requireApprovedStudent();
  const [
    { data: profile }, { data: allocation }, { count: unpaidFeesCount },
    { count: openComplaintsCount }, { count: totalNotifs }, { count: readNotifs }
  ] = await Promise.all([
    supabase.from("profiles").select("full_name, roll_number, course, branch, year").eq("id", userId).maybeSingle<{full_name:string;roll_number:string|null;course:string|null;branch:string|null;year:number|null}>(),
    supabase.from("allocations").select("academic_year, hostels(name, code), rooms(room_number, floor)").eq("student_id", userId).eq("is_active", true).maybeSingle<{academic_year:string;hostels:{name:string;code:string}|null;rooms:{room_number:string;floor:number}|null}>(),
    supabase.from("fees").select("id", {count:"exact",head:true}).eq("student_id",userId).in("status",["unpaid","partially_paid"]),
    supabase.from("complaints").select("id", {count:"exact",head:true}).eq("student_id",userId).in("status",["open","in_progress"]),
    supabase.from("notifications").select("id", {count:"exact",head:true}),
    supabase.from("notification_reads").select("notification_id", {count:"exact",head:true}).eq("user_id",userId)
  ]);
  const unreadCount = Math.max(0,(totalNotifs??0)-(readNotifs??0));
  const details = [profile?.roll_number,profile?.course,profile?.branch,profile?.year?`Year ${profile.year}`:null].filter(Boolean).join(" · ");
  const actions = [
    ["/student/profile","Personal profile","Update your student details"],
    ["/student/hostel","Hostel & complaints","Raise or track a maintenance issue"],
    ["/student/room","Room preferences","View your room and requests"],
    ["/student/payments","Fee payments","Review dues and payment receipts"],
    ["/student/documents","My documents","Upload and access hostel records"],
    ["/student/notifications","Notifications","Stay on top of hostel updates"]
  ];
  return <main className="space-y-7">
    <section className="relative overflow-hidden rounded-[22px] bg-[#123747] px-6 py-7 text-white shadow-xl shadow-slate-900/10 sm:px-9 sm:py-9">
      <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border-[42px] border-white/[0.05]"/>
      <div className="absolute bottom-[-95px] right-[22%] h-52 w-52 rounded-full bg-teal-400/10 blur-2xl"/>
      <div className="relative flex flex-wrap items-start justify-between gap-5">
        <div><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#c8ed79]">Your hostel, in one place</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-[-.05em] sm:text-4xl">Welcome back, {profile?.full_name ?? "Student"}<span className="text-[#c8ed79]">.</span></h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">{details || "Your approved student workspace is ready."}</p>
        </div>
        <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur"><Badge tone="success">Approved account</Badge><p className="mt-2 text-[10px] text-slate-300">MMMUT · Gorakhpur</p></div>
      </div>
      <div className="relative mt-8 flex flex-wrap gap-3"><a href="/student/payments" className="rounded-lg bg-[#c8ed79] px-4 py-2.5 text-xs font-extrabold text-[#173342] hover:bg-[#d7f59a]">View fee details ↗</a><a href="/student/hostel" className="rounded-lg border border-white/25 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10">Raise a complaint</a></div>
    </section>
    <section aria-label="Summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="metric-card"><p className="metric-label">Room allocation</p><p className="metric-value text-[22px]">{allocation?.hostels && allocation?.rooms ? `${allocation.hostels.code} · ${allocation.rooms.room_number}` : "Pending"}</p><p className="metric-foot">{allocation?.hostels?.name ?? "No room allotted yet"}</p></div>
      <div className="metric-card"><p className="metric-label">Outstanding fee items</p><p className="metric-value">{unpaidFeesCount??0}</p><p className="metric-foot">Needs your attention</p></div>
      <div className="metric-card"><p className="metric-label">Open complaints</p><p className="metric-value">{openComplaintsCount??0}</p><p className="metric-foot">Being tracked by the hostel</p></div>
      <div className="metric-card"><p className="metric-label">Unread notifications</p><p className="metric-value">{unreadCount}</p><p className="metric-foot">Latest hostel announcements</p></div>
    </section>
    <section><div className="mb-4 flex items-end justify-between gap-3"><div><p className="page-eyebrow">Shortcuts</p><h2 className="mt-1 text-xl font-extrabold tracking-tight">What would you like to do?</h2></div><span className="text-[11px] text-slate-500">Student services</span></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{actions.map(([href,title,desc],i)=><a className="action-link min-h-[91px]" href={href} key={href}><span><span className="block text-sm">{title}</span><span className="mt-1 block text-[10px] font-medium leading-5 text-slate-500">{desc}</span></span><span className="action-arrow">↗</span></a>)}</div>
    </section>
  </main>;
}
