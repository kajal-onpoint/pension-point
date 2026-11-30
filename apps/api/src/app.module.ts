import { Module } from "@nestjs/common";
import { AuditModule } from "./audit/audit.module";
import { DbModule } from "./db/db.module";
import { HealthController } from "./health.controller";
import { PlatformModule } from "./platform/platform.module";
import { TenancyModule } from "./tenancy/tenancy.module";

/**
 * Feature modules are added story by story; see docs/07 §2. TenancyModule stays first so its
 * global TenantGuard runs before any auth guard.
 */
@Module({
  imports: [DbModule, TenancyModule, AuditModule, PlatformModule],
  controllers: [HealthController],
})
export class AppModule {}
