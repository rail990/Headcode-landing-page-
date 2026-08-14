import { describe, expect, it, vi } from "vitest";
import type { HardwareDriver } from "../../shared/control/hardware";
import { ApplicationControlService, type ControlStateRepository } from "./controlService";

function repository(): ControlStateRepository {
  return {
    assertLayoutOwned: vi.fn().mockResolvedValue(undefined),
    assertLocomotiveOwned: vi.fn().mockResolvedValue({ layoutId: 7 }),
    setLocomotiveCommandedState: vi.fn().mockResolvedValue(undefined),
    stopAllLocomotives: vi.fn().mockResolvedValue(undefined),
  };
}

function driver(): HardwareDriver {
  return {
    id: "test-driver",
    capabilities: {
      layoutModes: ["dc", "dcc", "hybrid"], locomotiveControl: true, emergencyStop: true,
      pointControl: true, signalControl: true, occupancyFeedback: true, pointFeedback: true,
    },
    connectionState: vi.fn().mockResolvedValue("connected"),
    execute: vi.fn().mockImplementation(async command => ({ commandId: command.commandId, status: "acknowledged", acknowledgedAt: new Date() })),
    subscribe: vi.fn().mockReturnValue(() => undefined),
  };
}

describe("application control service", () => {
  it("routes emergency stop through ownership, commanded state, and a hardware-neutral driver", async () => {
    const repo = repository();
    const hardware = driver();
    const service = new ApplicationControlService(repo, hardware);
    const result = await service.execute(
      { type: "emergency_stop", layoutId: 7, reason: "Operator stop" },
      { userId: 3, requestedAt: new Date("2026-08-14T12:00:00Z") },
    );
    expect(repo.assertLayoutOwned).toHaveBeenCalledWith(3, 7);
    expect(repo.stopAllLocomotives).toHaveBeenCalledWith(7);
    expect(hardware.execute).toHaveBeenCalledWith(expect.objectContaining({ type: "emergency_stop", layoutId: 7 }));
    expect(result.accepted).toBe(true);
  });

  it("preserves DC, DCC, and Hybrid as driver capabilities", () => {
    expect(driver().capabilities.layoutModes).toEqual(["dc", "dcc", "hybrid"]);
  });

  it("records a command safely when no physical driver is configured", async () => {
    const repo = repository();
    const result = await new ApplicationControlService(repo).execute(
      { type: "set_locomotive_speed", layoutId: 7, locomotiveId: 2, speed: 20, direction: "forward" },
      { userId: 3, requestedAt: new Date() },
    );
    expect(repo.setLocomotiveCommandedState).toHaveBeenCalledWith(2, 20, "forward");
    expect(result).toMatchObject({ accepted: true, detail: expect.stringMatching(/no hardware driver/i) });
  });

  it("does not execute when ownership is rejected", async () => {
    const repo = repository();
    (repo.assertLayoutOwned as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("Layout not found"));
    await expect(new ApplicationControlService(repo, driver()).execute(
      { type: "emergency_stop", layoutId: 99, reason: "Denied" },
      { userId: 3, requestedAt: new Date() },
    )).rejects.toThrow(/Layout not found/);
    expect(repo.stopAllLocomotives).not.toHaveBeenCalled();
  });
});
