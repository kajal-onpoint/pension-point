import { Controller, Get, Req } from "@nestjs/common";
import type { Request } from "express";
import { Public } from "../auth/decorators";

/** Public shell data for the resolved tenant (used by the web header and login page). */
@Public()
@Controller("tenant")
export class TenantController {
  @Get()
  current(@Req() req: Request): {
    code: string;
    nameEn: string;
    nameMr: string;
    status: string;
    defaultLang: string;
    branding: Record<string, unknown>;
  } {
    // TenantGuard guarantees req.tenant on tenant-scoped routes.
    const t = req.tenant!;
    return {
      code: t.code,
      nameEn: t.nameEn,
      nameMr: t.nameMr,
      status: t.status,
      defaultLang: t.defaultLang,
      branding: t.branding,
    };
  }
}
