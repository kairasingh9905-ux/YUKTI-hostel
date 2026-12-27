import { Badge, Card, EmptyState } from "@yukti/ui";
import { RealtimeNotificationListener } from "@/components/realtime-notifications";
import { markNotificationReadAction } from "@/lib/actions/student";
import { requireApprovedStudent } from "@/lib/auth";

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  category: string;
  target_role: string;
  created_at: string;
}

export default async function StudentNotificationsPage() {
  const { userId, supabase } = await requireApprovedStudent();

  const [{ data: notifications }, { data: reads }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, title, body, category, target_role, created_at")
      .order("created_at", { ascending: false })
      .limit(30)
      .returns<NotificationRow[]>(),
    supabase
      .from("notification_reads")
      .select("notification_id")
      .eq("user_id", userId)
      .returns<{ notification_id: string }[]>()
  ]);

  const readIds = new Set((reads ?? []).map((r) => r.notification_id));

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        <p className="text-sm text-slate-600">
          Hostel announcements and personal updates from the warden office.
        </p>
      </div>

      <RealtimeNotificationListener userId={userId} />

      {!notifications || notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="You are all caught up."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const isRead = readIds.has(n.id);
            return (
              <Card key={n.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {n.title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-700">{n.body}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      {n.category} · {new Date(n.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={isRead ? "neutral" : "info"}>
                      {isRead ? "Read" : "Unread"}
                    </Badge>
                    {!isRead ? (
                      <form action={markNotificationReadAction}>
                        <input
                          type="hidden"
                          name="notificationId"
                          value={n.id}
                        />
                        <button
                          type="submit"
                          className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Mark read
                        </button>
                      </form>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
