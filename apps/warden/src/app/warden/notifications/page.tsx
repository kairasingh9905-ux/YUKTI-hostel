import { Badge, Card, EmptyState } from "@yukti/ui";
import { requireWarden } from "@/lib/auth";
import { NotificationForm } from "./notification-form";

interface NotifRow {
  id: string;
  target_role: string;
  title: string;
  body: string;
  category: string;
  created_at: string;
}

export default async function WardenNotificationsPage() {
  const { supabase } = await requireWarden();

  const { data: notifications } = await supabase
    .from("notifications")
    .select("id, target_role, title, body, category, created_at")
    .order("created_at", { ascending: false })
    .limit(30)
    .returns<NotifRow[]>();

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        <p className="text-sm text-slate-600">
          Send hostel announcements or direct alerts to students.
        </p>
      </div>

      <Card title="Send Notification">
        <NotificationForm />
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Recent Sent</h2>
        {!notifications || notifications.length === 0 ? (
          <EmptyState title="No notifications yet" description="Sent notifications will appear here." />
        ) : (
          notifications.map((n) => (
            <Card key={n.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{n.title}</p>
                  <p className="mt-1 text-sm text-slate-700">{n.body}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {n.category} · {new Date(n.created_at).toLocaleString()}
                  </p>
                </div>
                <Badge tone="info">{n.target_role}</Badge>
              </div>
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
