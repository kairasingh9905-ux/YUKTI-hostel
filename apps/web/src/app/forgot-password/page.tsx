import { Card } from "@yukti/ui";
import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6">
        <p className="text-sm font-medium uppercase tracking-wide text-sky-700">
          Yukti AI · MMMUT
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Forgot password
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your email to receive a password reset link.
        </p>
      </div>
      <Card>
        <ForgotPasswordForm />
      </Card>
    </main>
  );
}
