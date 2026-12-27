import type { ReactNode } from "react";

const NAV_LINKS = [
  { href: "/student", label: "Overview" },
  { href: "/student/profile", label: "My profile" },
  { href: "/student/hostel", label: "Hostel & complaints" },
  { href: "/student/room", label: "Room" },
  { href: "/student/documents", label: "Documents" },
  { href: "/student/leave", label: "Leave" },
  { href: "/student/mess", label: "Mess" },
  { href: "/student/payments", label: "Fee payments" },
  { href: "/student/renewal", label: "Renewal" },
  { href: "/student/clearance", label: "Clearance" },
  { href: "/student/notifications", label: "Notifications" }
];

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <a href="/student" className="brand-lockup">
          <span className="brand-mark">Y</span>
          <span><span className="brand-name block">Yukti AI</span><span className="brand-caption block">Student portal</span></span>
        </a>
        <div className="nav-caption">Your workspace</div>
        <nav aria-label="Student navigation" className="portal-nav">
          {NAV_LINKS.map((link) => <a key={link.href} href={link.href}><span className="nav-dot" />{link.label}</a>)}
        </nav>
        <div className="sidebar-bottom"><p className="sidebar-note">MMMUT Gorakhpur<br/>Hostel life, made simpler.</p></div>
      </aside>
      <div className="portal-main">
        <header className="portal-topbar">
          <span className="topbar-label">Student workspace</span>
          <div className="topbar-right"><span className="status-pill">Portal online</span><form method="post" action="/auth/signout"><button type="submit" className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-teal-600 hover:text-teal-700">Sign out</button></form></div>
        </header>
        <div className="portal-content">{children}</div>
      </div>
    </div>
  );
}
