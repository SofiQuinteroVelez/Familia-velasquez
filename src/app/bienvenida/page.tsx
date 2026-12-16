import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/components/household/sign-out-button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { getHousehold } from "@/lib/household";
import { OnboardingForm } from "./onboarding-form";

export default function WelcomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">¡Bienvenida, bienvenido!</h1>
      <p className="mt-2 mb-8 text-muted">
        Crea el hogar que van a compartir o únete al de tu pareja con su código.
      </p>
      <Suspense fallback={<PageSkeleton />}>
        <WelcomeGate />
      </Suspense>
      <SignOutButton className="mt-6 self-center" />
    </main>
  );
}

async function WelcomeGate() {
  const result = await getHousehold();
  if (result.status === "anonymous") redirect("/login");
  if (result.status === "ok") redirect("/");
  return <OnboardingForm />;
}
