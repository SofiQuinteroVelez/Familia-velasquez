import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { HouseholdProvider } from "@/components/household/household-provider";
import { BottomNav } from "@/components/nav/bottom-nav";
import { Fab, FabProvider } from "@/components/nav/fab";
import { SETTINGS } from "@/components/nav/nav-items";
import { SideNav } from "@/components/nav/side-nav";
import { PageSkeleton } from "@/components/ui/skeleton";
import { getHousehold } from "@/lib/household";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <FabProvider>
      <SideNav />

      <div className="lg:pl-64">
        <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 pt-[env(safe-area-inset-top)] pb-[calc(9rem+env(safe-area-inset-bottom))] md:max-w-2xl lg:max-w-6xl lg:px-10 lg:pt-10 lg:pb-16">
          {/* Encabezado solo en teléfono y tablet: en escritorio está la barra lateral. */}
          <header className="flex items-center justify-between py-4 lg:hidden">
            <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <span aria-hidden className="flex gap-1">
                <span className="size-2.5 rounded-full bg-person-1" />
                <span className="size-2.5 rounded-full bg-person-2" />
              </span>
              Nuestras finanzas
            </Link>
            <Link
              href={SETTINGS.href}
              aria-label={SETTINGS.label}
              className="rounded-full p-2 text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              {SETTINGS.icon}
            </Link>
          </header>

          <main className="flex-1">
            <Suspense fallback={<PageSkeleton />}>
              <HouseholdGate>{children}</HouseholdGate>
            </Suspense>
          </main>
        </div>
      </div>

      <Fab />
      <BottomNav />
    </FabProvider>
  );
}

/** Exige sesión y hogar; entrega los datos del hogar a toda la app. */
async function HouseholdGate({ children }: { children: React.ReactNode }) {
  const result = await getHousehold();
  if (result.status === "anonymous") redirect("/login");
  if (result.status === "no-household") redirect("/bienvenida");
  return <HouseholdProvider initial={result.data}>{children}</HouseholdProvider>;
}
