import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";

/** Feature modules (tenancy, audit, auth, access, ...) are added story by story; see docs/07 §2. */
@Module({ controllers: [HealthController] })
export class AppModule {}
