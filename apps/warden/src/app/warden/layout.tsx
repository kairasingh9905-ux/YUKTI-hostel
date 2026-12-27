import type { ReactNode } from "react";

const NAV_LINKS = [
  { href: "/warden", label: "Overview" },
  { href: "/warden/approvals", label: "Approvals" },
  { href: "/warden/students", label: "Students" },
  { href: "/warden/rooms", label: "Rooms" },
  { href: "/warden/complaints", label: "Complaints" },
  { href: "/warden/leave", label: "Leave register" },
  { href: "/warden/payments", label: "Fee collection" },
  { href: "/warden/mess", label: "Mess" },
  { href: "/warden/renewal", label: "Renewals" },
  { href: "/warden/clearance", label: "Clearance" },
  { href: "/warden/notifications", label: "Notifications" },
  { href: "/warden/roles", label: "Team & roles" },
  { href: "/warden/audit-log", label: "Audit log" }
];

export default function WardenLayout({ children }: { children: ReactNode }) {
  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <a href="/warden" className="brand-lockup">
          <span className="brand-mark">Y</span>
          <span><span className="brand-name block">Yukti AI</span><span className="brand-caption block">Warden console</span></span>
        </a>
        <div className="nav-caption">Administration</div>
        <nav aria-label="Warden navigation" className="portal-nav">
          {NAV_LINKS.map((link) => <a key={link.href} href={link.href}><span className="nav-dot" />{link.label}</a>)}
        </nav>
        <div className="sidebar-bottom"><p className="sidebar-note">MMMUT Gorakhpur<br/>Hostel operations console.</p></div>
      </aside>
      <div className="portal-main">
        <header className="portal-topbar">
          <span className="topbar-label">Administration workspace</span>
          <div className="topbar-right"><span className="status-pill">System operational</span><form method="post" action="/auth/signout"><button type="submit" className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-teal-600 hover:text-teal-700">Sign out</button></form></div>
        </header>
        <div className="portal-content">{children}</div>
      </div>
    </div>
  );
}
