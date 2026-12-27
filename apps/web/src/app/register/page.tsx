import { Card } from "@yukti/ui";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-10">
      <div className="mb-6">
        <p className="text-sm font-medium uppercase tracking-wide text-sky-700">
          Yukti AI · MMMUT
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Student Registration
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          New accounts remain pending until verified and approved by a warden.
        </p>
      </div>
      <Card>
        <RegisterForm />
      </Card>
    </main>
  );
}
