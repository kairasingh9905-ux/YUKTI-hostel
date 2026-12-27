import { LoadingSkeleton } from "@yukti/ui";

export default function WardenLoading() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <LoadingSkeleton label="Loading warden portal..." />
    </main>
  );
}
