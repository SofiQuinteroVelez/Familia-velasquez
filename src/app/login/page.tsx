import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <div className="mb-8">
        <div className="mb-4 flex gap-1.5" aria-hidden>
          <span className="size-3 rounded-full bg-person-1" />
          <span className="size-3 rounded-full bg-person-2" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Finanzas en pareja</h1>
        <p className="mt-2 text-muted">Gastos, tarjetas y metas del hogar, en un solo lugar.</p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
