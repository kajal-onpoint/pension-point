import { Controller, Get, HttpCode, Inject, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { RequirePermissions } from "../access/permission.guard";
import { principalOf } from "../auth/ports";
import { DemoService } from "./demo.service";

/** Demo data for a tenant in SETUP/UAT (never LIVE). Tenant admins only. */
@Controller("demo")
export class DemoController {
  constructor(@Inject(DemoService) private readonly svc: DemoService) {}

  @RequirePermissions("config.import")
  @Get()
  async status(@Req() req: Request) {
    return { ...(await this.svc.status()), tenantStatus: req.tenant?.status ?? null };
  }

  @RequirePermissions("config.import")
  @Post("load")
  @HttpCode(200)
  load(@Req() req: Request) {
    return this.svc.load(req.tenant?.status ?? "LIVE", principalOf(req).userId);
  }
}
