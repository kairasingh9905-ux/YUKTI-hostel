"use client";

import { ErrorState } from "@yukti/ui";

export default function StudentError({ error }: { error: Error }) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <ErrorState message={error.message || "Unable to load student page."} />
    </main>
  );
}
