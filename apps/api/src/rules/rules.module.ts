import { Module } from "@nestjs/common";
import { WorkflowModule } from "../workflow/workflow.module";
import { GrController } from "./gr.controller";
import { GrRepository } from "./gr.repository";
import { GrService } from "./gr.service";

/**
 * Rules: GR register, per-tenant GR adoption and tenant-recorded GRs (story 1.7). RuleSetService
 * (the engine's revision loader) is provided by WorkflowModule and reused here.
 */
@Module({
  imports: [WorkflowModule],
  controllers: [GrController],
  providers: [GrRepository, GrService],
  exports: [GrService],
})
export class RulesModule {}
