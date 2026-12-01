import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
} from "@nestjs/common";
import { caseInputSchema, caseUpdateSchema, workflowActionSchema } from "@pp/shared";
import type { Request } from "express";
import { RequireAnyPermission, RequirePermissions } from "../access/permission.guard";
import { principalOf } from "../auth/ports";
import { parse } from "../auth/validate";
import { CasesService } from "./cases.service";

/** Pension cases: create, edit, calculate, and act on the workflow (stories 1.10-1.12, demo slice). */
@Controller("cases")
export class CasesController {
  constructor(@Inject(CasesService) private readonly svc: CasesService) {}

  @RequireAnyPermission("case.view.scope", "case.view.all", "case.action.stage")
  @Get()
  list(@Req() req: Request, @Query("view") view?: string) {
    return this.svc.list(principalOf(req), view === "all" ? "all" : "queue");
  }

  @RequireAnyPermission("case.create", "case.edit.own")
  @Get("form-options")
  formOptions(@Req() req: Request) {
    return this.svc.formOptions(principalOf(req));
  }

  @RequirePermissions("case.create")
  @Post()
  create(@Req() req: Request, @Body() body: unknown) {
    return this.svc.create(principalOf(req), parse(caseInputSchema, body));
  }

  @RequireAnyPermission("case.view.scope", "case.view.all", "case.action.stage")
  @Get(":id")
  get(@Req() req: Request, @Param("id", ParseUUIDPipe) id: string) {
    return this.svc.get(principalOf(req), id);
  }

  @RequirePermissions("case.edit.own")
  @Put(":id")
  update(@Req() req: Request, @Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    const b = parse(caseUpdateSchema, body);
    return this.svc.update(principalOf(req), id, b.data, b.version);
  }

  @RequirePermissions("calc.run")
  @Post(":id/calculate")
  @HttpCode(200)
  calculate(@Req() req: Request, @Param("id", ParseUUIDPipe) id: string) {
    return this.svc.calculate(principalOf(req), id);
  }

  @RequireAnyPermission("case.action.stage", "case.reject", "case.reassign")
  @Post(":id/actions")
  @HttpCode(200)
  act(@Req() req: Request, @Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    return this.svc.act(principalOf(req), id, parse(workflowActionSchema, body));
  }
}
