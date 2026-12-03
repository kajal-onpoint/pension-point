"use client";

import { cn } from "@pp/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAdmin } from "./admin-kit";

export const ADMIN_SECTIONS = [
  { key: "overview", href: "/admin", perm: "config.view" },
  { key: "profile", href: "/admin/profile", perm: "config.view" },
  { key: "organisation", href: "/admin/organisation", perm: "config.view" },
  { key: "users", href: "/admin/users", perm: "users.view" },
  { key: "numberSeries", href: "/admin/number-series", perm: "config.view" },
  { key: "workflows", href: "/admin/workflows", perm: "config.view" },
  { key: "cycle", href: "/admin/cycle", perm: "config.view" },
  { key: "intake", href: "/admin/intake", perm: "config.view" },
  { key: "cases", href: "/admin/cases", perm: "case.discard" },
  { key: "grs", href: "/admin/grs", perm: "rules.view" },
  { key: "payCommissions", href: "/admin/pay-commissions", perm: "rules.view" },
] as const;

/** Section tabs across the top of every admin screen. */
export function AdminNav() {
  const t = useTranslations();
  const pathname = usePathname();
  const { can } = useAdmin();
  return (
    <nav aria-label={t("admin.sections")} className="-mx-1 overflow-x-auto">
      <ul className="flex min-w-max gap-1 border-b border-line">
        {ADMIN_SECTIONS.filter((s) => can(s.perm)).map((s) => {
          const active = s.href === "/admin" ? pathname === "/admin" : pathname.startsWith(s.href);
          return (
            <li key={s.key}>
              <Link
                href={s.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 items-center border-b-2 px-3 font-medium whitespace-nowrap",
                  active
                    ? "border-brand text-brand"
                    : "border-transparent text-ink-muted hover:text-ink",
                )}
              >
                {t(`admin.nav.${s.key}`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
