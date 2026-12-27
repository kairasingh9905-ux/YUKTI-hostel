import { LoadingSkeleton } from "@yukti/ui";

export default function PaymentsLoading() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <LoadingSkeleton label="Loading payments..." />
    </main>
  );
}
