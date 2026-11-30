import { Module } from "@nestjs/common";
import { AccessModule } from "./access/access.module";
import { AuditModule } from "./audit/audit.module";
import { AuthModule } from "./auth/auth.module";
import { DbModule } from "./db/db.module";
import { HealthController } from "./health.controller";
import { PlatformModule } from "./platform/platform.module";
import { TenancyModule } from "./tenancy/tenancy.module";

/**
 * Feature modules are added story by story; see docs/07 §2. TenancyModule stays first so its
 * global TenantGuard runs before the global AuthGuard (AuthModule, imported last).
 */
@Module({
  imports: [DbModule, TenancyModule, AuditModule, AccessModule, PlatformModule, AuthModule],
  controllers: [HealthController],
})
export class AppModule {}
