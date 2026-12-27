import { Badge, Card } from "@yukti/ui";

export default function PaymentsHomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-12">
      <div className="mb-6">
        <Badge tone="warning">Coming soon</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
          Online Payments Coming Soon
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Online payment processing is not enabled yet. You can view your dues,
          completed transactions, and printable receipts in the student portal.
        </p>
      </div>

      <Card
        title="How to pay hostel dues right now"
        description="Please pay through the university's offline/official process. Once verified, the warden will record your payment and issue a receipt."
      >
        <div className="flex flex-wrap gap-3 text-sm">
          <a
            href="/student/payments"
            className="rounded-lg bg-sky-700 px-4 py-2 font-semibold text-white hover:bg-sky-800"
          >
            View Dues &amp; Receipts
          </a>
          <a
            href="/student"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium text-slate-800 hover:bg-slate-50"
          >
            Student Dashboard
          </a>
        </div>
      </Card>
    </main>
  );
}
