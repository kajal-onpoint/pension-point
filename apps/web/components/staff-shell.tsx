"use client";

import type { PermissionCode } from "@pp/shared";
import { AppShell, type NavSection } from "@pp/ui";
import {
  BarChart3,
  FilePlus2,
  FileStack,
  HandCoins,
  Inbox,
  LayoutDashboard,
  Palette,
  Settings2,
  ReceiptIndianRupee,
  Upload,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { navAllowed } from "../lib/nav-access";
import { LanguageToggle } from "./language-toggle";
import { SessionActions } from "./session-actions";

type NavKey =
  | "dashboard"
  | "myQueue"
  | "cases"
  | "newCase"
  | "import"
  | "monthlyBill"
  | "arrears"
  | "pensioners"
  | "reports"
  | "uiKit"
  | "settings";

interface NavEntry {
  key: NavKey;
  href: string;
  icon: NavSection["items"][number]["icon"];
  /** Shown when the user holds any of these (null: every signed-in user). The API still enforces. */
  anyOf: PermissionCode[] | null;
}

/** Order from docs/11 §2. Hrefs without a page yet are placeholders for later stories. */
const NAV: { section?: "admin"; items: NavEntry[] }[] = [
  {
    items: [
      { key: "dashboard", href: "/", icon: LayoutDashboard, anyOf: null },
      { key: "myQueue", href: "/cases", icon: Inbox, anyOf: ["case.action.stage"] },
      {
        key: "cases",
        href: "/cases/all",
        icon: FileStack,
        anyOf: ["case.view.scope", "case.view.all"],
      },
      { key: "newCase", href: "/cases/new", icon: FilePlus2, anyOf: ["case.create"] },
      { key: "import", href: "/imports", icon: Upload, anyOf: ["import.run"] },
      { key: "monthlyBill", href: "/roll", icon: ReceiptIndianRupee, anyOf: ["roll.view"] },
      { key: "arrears", href: "/adjustments", icon: HandCoins, anyOf: ["adjustment.view"] },
      { key: "pensioners", href: "/pensioners", icon: Users, anyOf: ["pensioner.view"] },
      { key: "reports", href: "/reports", icon: BarChart3, anyOf: ["report.view"] },
    ],
  },
  {
    section: "admin",
    items: [
      { key: "settings", href: "/admin", icon: Settings2, anyOf: ["config.view", "users.view"] },
      { key: "uiKit", href: "/ui-kit", icon: Palette, anyOf: ["config.profile.edit"] },
    ],
  },
];

export interface StaffShellProps {
  productName: string;
  logoSrc: string | undefined;
  environmentLabel?: string;
  queueCount?: number;
  tenantCode: string;
  user: { name: string; designation: string };
  /** The session's effective permissions, from GET /auth/me. */
  permissions: string[];
  children: ReactNode;
}

export function StaffShell({
  productName,
  logoSrc,
  environmentLabel,
  queueCount,
  tenantCode,
  user,
  permissions,
  children,
}: StaffShellProps) {
  const t = useTranslations();
  const pathname = usePathname();

  const nav: NavSection[] = NAV.map((s) => ({
    ...(s.section ? { label: t(`nav.${s.section}`) } : {}),
    items: s.items
      .filter((i) => navAllowed(i.anyOf, permissions))
      .map((i) => ({
        href: i.href,
        label: t(`nav.${i.key}`),
        icon: i.icon,
        active: i.href === "/admin" ? pathname.startsWith("/admin") : pathname === i.href,
        ...(i.key === "myQueue" && queueCount ? { count: queueCount } : {}),
      })),
  })).filter((s) => s.items.length > 0);

  return (
    <AppShell
      tenant={{ productName, logoSrc, logoAlt: "" }}
      {...(environmentLabel ? { environmentLabel } : {})}
      user={user}
      headerActions={
        <>
          <LanguageToggle />
          <SessionActions tenantCode={tenantCode} />
        </>
      }
      nav={nav}
      navLabel={t("common.mainNav")}
      openMenuLabel={t("common.openMenu")}
      skipToContentLabel={t("common.skipToContent")}
      linkComponent={Link}
    >
      {children}
    </AppShell>
  );
}
