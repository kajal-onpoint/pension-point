import { Controller, Get } from "@nestjs/common";
import { LANGUAGES } from "@pp/shared";

@Controller("health")
export class HealthController {
  @Get()
  check(): { status: "ok"; languages: readonly string[] } {
    return { status: "ok", languages: LANGUAGES };
  }
}
