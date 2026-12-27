"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface LiveNotification {
  id: string;
  title: string;
  body: string;
  category: string;
  created_at: string;
}

/**
 * Subscribes to Supabase Realtime postgres_changes on public.notifications
 * scoped strictly to the signed-in user's direct notifications (recipient_id).
 * Postgres RLS independently ensures no other user's direct rows are delivered.
 */
export function RealtimeNotificationListener({ userId }: { userId: string }) {
  const [liveItems, setLiveItems] = useState<LiveNotification[]>([]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${userId}`
        },
        (payload) => {
          const row = payload.new as LiveNotification;
          setLiveItems((prev) =>
            prev.some((item) => item.id === row.id) ? prev : [row, ...prev]
          );
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  if (liveItems.length === 0) {
    return null;
  }

  return (
    <section
      aria-live="polite"
      className="space-y-2 rounded-xl border border-sky-200 bg-sky-50 p-4"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">
        New live alerts ({liveItems.length})
      </p>
      {liveItems.map((n) => (
        <div
          key={n.id}
          className="rounded-lg border border-sky-100 bg-white px-3 py-2 text-sm"
        >
          <p className="font-semibold text-slate-900">{n.title}</p>
          <p className="text-slate-700">{n.body}</p>
        </div>
      ))}
    </section>
  );
}
