"use client";

import { ErrorState } from "@yukti/ui";

export default function PaymentsError({ error }: { error: Error }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <ErrorState message={error.message || "Unable to load payments page."} />
    </main>
  );
}
