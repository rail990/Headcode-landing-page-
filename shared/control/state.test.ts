import { describe, expect, it } from "vitest";
import {
  isCommandFailure, isConnectionRestrictive, isOccupancyRestrictive,
  isPointProved, normalizeObservation, restrictiveSignalAspect,
} from "./state";

describe("restrictive control state", () => {
  it.each(["occupied", "unknown", "stale", "fault"] as const)("treats %s occupancy as restrictive", state => {
    expect(isOccupancyRestrictive(state)).toBe(true);
  });

  it("treats only clear occupancy as non-restrictive", () => {
    expect(isOccupancyRestrictive("clear")).toBe(false);
  });

  it.each(["moving", "unknown", "unproved", "fault"] as const)("does not prove a point in %s state", state => {
    expect(isPointProved(state)).toBe(false);
  });

  it("recognises proved point positions", () => {
    expect(isPointProved("normal")).toBe(true);
    expect(isPointProved("reverse")).toBe(true);
  });

  it("makes stale feedback restrictive", () => {
    const observation = normalizeObservation(
      { value: "clear" as const, quality: "current", observedAt: new Date("2026-01-01T00:00:00Z") },
      new Date("2026-01-01T00:00:11Z"),
      10_000,
    );
    expect(observation.quality).toBe("stale");
    expect(isConnectionRestrictive("degraded")).toBe(true);
    expect(restrictiveSignalAspect).toBe("red");
  });

  it.each(["rejected", "timed_out", "failed"] as const)("recognises %s acknowledgements as failures", status => {
    expect(isCommandFailure(status)).toBe(true);
  });
});
