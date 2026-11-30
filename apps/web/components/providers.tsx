"use client";

import { TooltipProvider } from "@pp/ui";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return <TooltipProvider>{children}</TooltipProvider>;
}
