"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; count?: number };

//Pill tabs: the current screen glows in the guild violet
export function NavTabs({ items }: { items: NavItem[] }) {
  const path = usePathname();
  //Longest matching prefix wins, so /quests/new lights "New quest", not "My quests"
  const active = items
    .filter((n) => path === n.href || path.startsWith(n.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav aria-label="Main" className="-mx-1 flex gap-1 overflow-x-auto pb-2">
      {items.map((n) => {
        const on = n.href === active;
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? "page" : undefined}
            className={`relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors sm:text-[0.95rem] ${
              on ? "bg-brand-soft text-brand shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--brand)_35%,transparent)]" : "text-muted hover:bg-sunken hover:text-ink"
            }`}
          >
            {n.label}
            {!!n.count && (
              <span className="font-pixel ml-1.5 inline-block min-w-6 rounded-full bg-gold-bright px-1.5 text-center text-xs leading-5 text-[#241500]" aria-label={`${n.count} waiting`}>
                {n.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
