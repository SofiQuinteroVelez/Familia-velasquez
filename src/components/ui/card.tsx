import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-border bg-surface p-4 lg:p-6 ${className}`}>
      {children}
    </section>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center lg:py-16">
      <p className="font-medium">{title}</p>
      {hint ? <p className="mt-1 text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

/**
 * Título de la página. En escritorio, `actions` (p. ej. el selector de mes)
 * va a la derecha del título; en el teléfono, debajo.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  hideTitleOnMobile = false,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  hideTitleOnMobile?: boolean;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 lg:mb-8 lg:flex-row lg:items-end lg:justify-between">
      <div className={hideTitleOnMobile ? "sr-only lg:not-sr-only" : undefined}>
        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-1 hidden text-muted lg:block">{subtitle}</p> : null}
      </div>
      {actions ? <div className="lg:w-80">{actions}</div> : null}
    </div>
  );
}

/** Compatibilidad: título simple. */
export function PageTitle({ children }: { children: string }) {
  return <PageHeader title={children} />;
}
