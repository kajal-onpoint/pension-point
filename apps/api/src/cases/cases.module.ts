import { Module } from "@nestjs/common";
import { CasesController } from "./cases.controller";
import { CasesRepository } from "./cases.repository";
import { CasesService } from "./cases.service";

/** Pension cases (docs/07 §2 `cases` + `calc`, demo slice). Uses the global WorkflowRuntime. */
@Module({
  controllers: [CasesController],
  providers: [CasesRepository, CasesService],
  exports: [CasesService],
})
export class CasesModule {}
