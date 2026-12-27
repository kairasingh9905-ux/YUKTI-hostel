import { requireWarden } from "@/lib/auth";

export default async function WardenDashboardPage() {
  const { supabase } = await requireWarden();
  const [
    {count:pendingApprovals},{count:approvedStudents},{count:openComplaints},
    {count:unpaidFees},{count:pendingRoomPrefs},{count:totalLeaves}
  ] = await Promise.all([
    supabase.from("profiles").select("id",{count:"exact",head:true}).eq("role","student").eq("status","pending"),
    supabase.from("profiles").select("id",{count:"exact",head:true}).eq("role","student").eq("status","approved"),
    supabase.from("complaints").select("id",{count:"exact",head:true}).in("status",["open","in_progress"]),
    supabase.from("fees").select("id",{count:"exact",head:true}).in("status",["unpaid","partially_paid"]),
    supabase.from("room_preferences").select("id",{count:"exact",head:true}).eq("status","pending"),
    supabase.from("leave_applications").select("id",{count:"exact",head:true})
  ]);
  const metrics=[
    ["Pending approvals",pendingApprovals??0,"Review new student accounts","/warden/approvals"],
    ["Approved students",approvedStudents??0,"Active student accounts","/warden/students"],
    ["Open complaints",openComplaints??0,"Require follow-up","/warden/complaints"],
    ["Unpaid fee records",unpaidFees??0,"Outstanding hostel dues","/warden/payments"],
    ["Room requests",pendingRoomPrefs??0,"Awaiting allocation review","/warden/rooms"],
    ["Leave applications",totalLeaves??0,"Submitted · read-only list","/warden/leave"]
  ];
  const actions=[["/warden/approvals","Account approvals","Verify and process student requests"],["/warden/students","Student directory","Find a student and view their record"],["/warden/rooms","Room management","Manage rooms and allocation requests"],["/warden/complaints","Complaint centre","Track issues and respond to students"],["/warden/payments","Fee collection","Review payment records and receipts"],["/warden/audit-log","Audit trail","Review administrative activity"]];
  return <main className="space-y-7">
    <section className="relative overflow-hidden rounded-[22px] bg-[#123747] px-6 py-8 text-white shadow-xl shadow-slate-900/10 sm:px-9">
      <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border-[42px] border-white/[0.05]"/>
      <div className="relative"><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#c8ed79]">Hostel operations · MMMUT</p><h1 className="mt-3 text-3xl font-extrabold tracking-[-.05em] sm:text-4xl">Warden overview<span className="text-[#c8ed79]">.</span></h1><p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">A clear view of student services, room requests, fee records and hostel issues.</p></div>
    </section>
    <section><div className="mb-4"><p className="page-eyebrow">Live snapshot</p><h2 className="mt-1 text-xl font-extrabold tracking-tight">Hostel at a glance</h2></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{metrics.map(([label,value,note,href])=><a href={String(href)} key={String(label)} className="metric-card block hover:-translate-y-1 hover:shadow-md"><p className="metric-label">{label}</p><p className="metric-value">{value}</p><p className="metric-foot">{note} <span className="text-teal-700">↗</span></p></a>)}</div>
    </section>
    <section><div className="mb-4"><p className="page-eyebrow">Work queue</p><h2 className="mt-1 text-xl font-extrabold tracking-tight">Quick actions</h2></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{actions.map(([href,title,desc])=><a className="action-link min-h-[91px]" href={href} key={href}><span><span className="block text-sm">{title}</span><span className="mt-1 block text-[10px] font-medium leading-5 text-slate-500">{desc}</span></span><span className="action-arrow">↗</span></a>)}</div>
    </section>
  </main>;
}
