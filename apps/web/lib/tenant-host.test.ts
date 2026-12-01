import { describe, expect, it } from "vitest";
import { inviteUrl, tenantOrigin } from "./tenant-host";

describe("tenantOrigin", () => {
  it("swaps the tenant label on a tenant host", () => {
    expect(tenantOrigin("KMC", "https:", "tmc.pensionpoint.in")).toBe(
      "https://kmc.pensionpoint.in",
    );
  });
  it("keeps the port on localhost", () => {
    expect(tenantOrigin("KMC", "http:", "localhost:3000")).toBe("http://kmc.localhost:3000");
    expect(tenantOrigin("KMC", "http:", "tmc.localhost:3000")).toBe("http://kmc.localhost:3000");
  });
  it("gives no address on a host without a tenant label", () => {
    expect(tenantOrigin("KMC", "https:", "pension-point-web.vercel.app")).toBeNull();
    expect(tenantOrigin("KMC", "https:", "pensionpoint.in")).toBeNull();
  });
});

describe("inviteUrl", () => {
  it("joins the tenant origin and the invite path", () => {
    expect(
      inviteUrl("PMC", "/invite#abc", { protocol: "https:", host: "tmc.pensionpoint.in" }),
    ).toBe("https://pmc.pensionpoint.in/invite#abc");
  });
});
