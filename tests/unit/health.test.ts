import { describe, expect, it } from "vitest";
import { getHealthPayload } from "../../src/server/health";

describe("health payload", () => {
  it("reports process liveness without claiming database readiness", () => {
    expect(getHealthPayload()).toEqual({
      status: "ok",
      service: "cineview-web",
      dependencies: "not-configured",
    });
  });
});
