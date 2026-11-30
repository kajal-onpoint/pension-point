"use client";

import { AppShell, type NavSection } from "@pp/ui";
import {
  BarChart3,
  FilePlus2,
  FileStack,
  HandCoins,
  Inbox,
  LayoutDashboard,
  Palette,
  ReceiptIndianRupee,
  Upload,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LanguageToggle } from "./language-toggle";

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
  | "uiKit";

interface NavEntry {
  key: NavKey;
  href: string;
  icon: NavSection["items"][number]["icon"];
  /** Permission that will gate this item once roles land (story 0.5). */
  permission: string;
}

/** Order from docs/11 §2. Hrefs without a page yet are placeholders for later stories. */
const NAV: { section?: "admin"; items: NavEntry[] }[] = [
  {
    items: [
      { key: "dashboard", href: "/", icon: LayoutDashboard, permission: "dashboard.view" },
      { key: "myQueue", href: "/cases", icon: Inbox, permission: "case.view" },
      { key: "cases", href: "/cases/all", icon: FileStack, permission: "case.view" },
      { key: "newCase", href: "/cases/new", icon: FilePlus2, permission: "case.create" },
      { key: "import", href: "/imports", icon: Upload, permission: "import.run" },
      { key: "monthlyBill", href: "/roll", icon: ReceiptIndianRupee, permission: "roll.view" },
      { key: "arrears", href: "/adjustments", icon: HandCoins, permission: "adjustment.view" },
      { key: "pensioners", href: "/pensioners", icon: Users, permission: "pensioner.view" },
      { key: "reports", href: "/reports", icon: BarChart3, permission: "report.view" },
    ],
  },
  {
    section: "admin",
    items: [{ key: "uiKit", href: "/ui-kit", icon: Palette, permission: "platform.ui-kit" }],
  },
];

/** Placeholder until story 0.5 supplies the session's permissions. Shows everything. */
function can(_permission: string): boolean {
  return true;
}

export interface StaffShellProps {
  productName: string;
  logoSrc: string | undefined;
  environmentLabel?: string;
  queueCount?: number;
  children: ReactNode;
}

export function StaffShell({
  productName,
  logoSrc,
  environmentLabel,
  queueCount,
  children,
}: StaffShellProps) {
  const t = useTranslations();
  const pathname = usePathname();

  const nav: NavSection[] = NAV.map((s) => ({
    ...(s.section ? { label: t(`nav.${s.section}`) } : {}),
    items: s.items
      .filter((i) => can(i.permission))
      .map((i) => ({
        href: i.href,
        label: t(`nav.${i.key}`),
        icon: i.icon,
        active: pathname === i.href,
        ...(i.key === "myQueue" && queueCount ? { count: queueCount } : {}),
      })),
  })).filter((s) => s.items.length > 0);

  return (
    <AppShell
      tenant={{ productName, logoSrc, logoAlt: "" }}
      {...(environmentLabel ? { environmentLabel } : {})}
      user={{ name: t("user.sampleName"), designation: t("user.sampleDesignation") }}
      headerActions={<LanguageToggle />}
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
