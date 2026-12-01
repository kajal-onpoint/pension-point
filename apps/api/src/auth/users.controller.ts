import { Body, Controller, Inject, Param, ParseUUIDPipe, Post, Req } from "@nestjs/common";
import { inviteCreateSchema, type InviteCreated } from "@pp/shared";
import type { Request } from "express";
import { RequirePermissions } from "../access/permission.guard";
import { principalOf } from "./ports";
import { UsersService } from "./users.service";
import { parse } from "./validate";

/**
 * Tenant admins invite staff. Until notifications (email) land, the response carries the
 * one-time token so the admin screen can show the link; it is never logged or audited.
 */
@Controller("users")
export class UsersController {
  constructor(@Inject(UsersService) private readonly users: UsersService) {}

  @RequirePermissions("users.manage")
  @Post("invites")
  invite(@Req() req: Request, @Body() body: unknown): Promise<InviteCreated> {
    return this.users.createInvite(principalOf(req).userId, parse(inviteCreateSchema, body));
  }

  @RequirePermissions("users.manage")
  @Post(":id/invites")
  reissue(@Req() req: Request, @Param("id", ParseUUIDPipe) id: string): Promise<InviteCreated> {
    return this.users.reissueInvite(principalOf(req).userId, id);
  }
}
