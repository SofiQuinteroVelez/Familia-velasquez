"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FabSidebarButton } from "./fab";
import { SETTINGS, TABS, isActive, type NavItem } from "./nav-items";

/** Barra lateral de escritorio (lg y más). */
export function SideNav() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-border bg-surface px-4 py-6 lg:flex">
      <Link href="/" className="mb-8 flex items-center gap-2.5 px-3">
        <span aria-hidden className="flex gap-1">
          <span className="size-3 rounded-full bg-person-1" />
          <span className="size-3 rounded-full bg-person-2" />
        </span>
        <span className="text-lg font-semibold tracking-tight">Nuestras finanzas</span>
      </Link>

      <FabSidebarButton />

      <nav aria-label="Secciones" className="mt-6 flex-1">
        <ul className="flex flex-col gap-1">
          {TABS.map((item) => (
            <SideLink key={item.href} item={item} active={isActive(pathname, item.href)} />
          ))}
        </ul>
      </nav>

      <ul>
        <SideLink item={SETTINGS} active={isActive(pathname, SETTINGS.href)} />
      </ul>
    </aside>
  );
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
          active ? "bg-surface-2 text-foreground" : "text-muted hover:bg-surface-2/60 hover:text-foreground"
        }`}
      >
        {item.icon}
        {item.label}
      </Link>
    </li>
  );
}
