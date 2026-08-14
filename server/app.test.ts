import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the db module
vi.mock("./db", () => ({
  createBetaSignup: vi.fn().mockResolvedValue(undefined),
  getBetaSignupByEmail: vi.fn().mockResolvedValue(null),
  createLayout: vi.fn().mockResolvedValue(undefined),
  getLayoutsByUserId: vi.fn().mockResolvedValue([
    { id: 1, userId: 1, name: "Test Layout", description: null, mode: "dcc", gauge: "N", canvasState: null, createdAt: new Date(), updatedAt: new Date() },
  ]),
  getLayoutById: vi.fn().mockResolvedValue(
    { id: 1, userId: 1, name: "Test Layout", description: null, mode: "dcc", gauge: "N", canvasState: null, createdAt: new Date(), updatedAt: new Date() }
  ),
  updateLayout: vi.fn().mockResolvedValue(undefined),
  deleteLayout: vi.fn().mockResolvedValue(undefined),
  createTrack: vi.fn().mockResolvedValue(undefined),
  getTrackById: vi.fn().mockResolvedValue({ id: 1, layoutId: 1 }),
  getTracksByLayoutId: vi.fn().mockResolvedValue([
    { id: 1, layoutId: 1, type: "straight", x: 100, y: 100, rotation: 0, blockId: null, connections: null, createdAt: new Date(), updatedAt: new Date() },
  ]),
  updateTrack: vi.fn().mockResolvedValue(undefined),
  deleteTrack: vi.fn().mockResolvedValue(undefined),
  deleteTracksByLayoutId: vi.fn().mockResolvedValue(undefined),
  createBlock: vi.fn().mockResolvedValue(undefined),
  getBlocksByLayoutId: vi.fn().mockResolvedValue([
    { id: 1, layoutId: 1, name: "Block A", detectionMethod: "current_sensing", state: "clear", speedLimit: 0, brakingDistance: 2, allowShuntOverride: false, labelX: null, labelY: null, color: "#10b981", createdAt: new Date(), updatedAt: new Date() },
  ]),
  getBlockById: vi.fn().mockResolvedValue(
    { id: 1, layoutId: 1, name: "Block A", detectionMethod: "current_sensing", state: "clear", speedLimit: 0, brakingDistance: 2, allowShuntOverride: false, labelX: null, labelY: null, color: "#10b981", createdAt: new Date(), updatedAt: new Date() }
  ),
  updateBlock: vi.fn().mockResolvedValue(undefined),
  deleteBlock: vi.fn().mockResolvedValue(undefined),
  createSignal: vi.fn().mockResolvedValue(undefined),
  getSignalById: vi.fn().mockResolvedValue({ id: 1, layoutId: 1 }),
  getSignalsByLayoutId: vi.fn().mockResolvedValue([
    { id: 1, layoutId: 1, name: "S1", type: "3_aspect", protectsBlockId: 1, aspect: "red", x: 50, y: 50, rotation: 0, autoClear: true, dccAddress: null, createdAt: new Date(), updatedAt: new Date() },
  ]),
  updateSignal: vi.fn().mockResolvedValue(undefined),
  deleteSignal: vi.fn().mockResolvedValue(undefined),
  createPoint: vi.fn().mockResolvedValue(undefined),
  getPointById: vi.fn().mockResolvedValue({ id: 1, layoutId: 1 }),
  getPointsByLayoutId: vi.fn().mockResolvedValue([
    { id: 1, layoutId: 1, name: "P1", position: "normal", x: 200, y: 200, rotation: 0, dccAddress: 1, gpioPin: null, locked: false, createdAt: new Date(), updatedAt: new Date() },
  ]),
  updatePoint: vi.fn().mockResolvedValue(undefined),
  deletePoint: vi.fn().mockResolvedValue(undefined),
  createRoute: vi.fn().mockResolvedValue(undefined),
  getRouteById: vi.fn().mockResolvedValue(
    { id: 1, layoutId: 1, name: "Platform 1", description: null, state: "unset", pointSequence: null, signalSequence: null, reservedBlocks: null, color: "#3b82f6", createdAt: new Date(), updatedAt: new Date() }
  ),
  getRoutesByLayoutId: vi.fn().mockResolvedValue([
    { id: 1, layoutId: 1, name: "Platform 1", description: null, state: "unset", pointSequence: null, signalSequence: null, reservedBlocks: null, color: "#3b82f6", createdAt: new Date(), updatedAt: new Date() },
  ]),
  updateRoute: vi.fn().mockResolvedValue(undefined),
  deleteRoute: vi.fn().mockResolvedValue(undefined),
  createLoco: vi.fn().mockResolvedValue(undefined),
  getLocoById: vi.fn().mockResolvedValue({ id: 1, layoutId: 1, direction: "forward" }),
  getLocosByLayoutId: vi.fn().mockResolvedValue([
    { id: 1, layoutId: 1, name: "Class 66", dccAddress: 3, dcBlockId: null, mode: "dcc", maxSpeed: 128, currentSpeed: 0, direction: "forward", currentBlockId: null, manufacturer: "Dapol", model: "N Gauge", imageUrl: null, functions: null, notes: null, createdAt: new Date(), updatedAt: new Date() },
  ]),
  updateLoco: vi.fn().mockResolvedValue(undefined),
  deleteLoco: vi.fn().mockResolvedValue(undefined),
  setLocomotiveCommandedState: vi.fn().mockResolvedValue(undefined),
  stopAllLocomotives: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

vi.mock("./rateLimit", () => ({
  checkRateLimit: vi.fn().mockReturnValue(true),
  getClientIp: vi.fn().mockReturnValue("127.0.0.1"),
  checkSubmissionTiming: vi.fn().mockReturnValue(true),
}));

function createAuthContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-user-123",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
      ip: "127.0.0.1",
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
      ip: "127.0.0.1",
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("layouts", () => {
  it("lists layouts for authenticated user", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.layouts.list();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Test Layout");
  });

  it("creates a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.layouts.create({ name: "New Layout", mode: "dcc", gauge: "N" });
    expect(result).toEqual({ success: true });
  });

  it("gets a layout by id", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.layouts.get({ id: 1 });
    expect(result.name).toBe("Test Layout");
    expect(result.mode).toBe("dcc");
  });

  it("updates a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.layouts.update({ id: 1, name: "Updated Layout" });
    expect(result).toEqual({ success: true });
  });

  it("deletes a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.layouts.delete({ id: 1 });
    expect(result).toEqual({ success: true });
  });

  it("rejects unauthenticated access", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.layouts.list()).rejects.toThrow();
  });
});

describe("tracks", () => {
  it("lists tracks for a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.tracks.list({ layoutId: 1 });
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe("straight");
  });

  it("creates a track segment", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.tracks.create({ layoutId: 1, type: "curve", x: 200, y: 200 });
    expect(result).toEqual({ success: true });
  });

  it("deletes a track segment", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.tracks.delete({ id: 1 });
    expect(result).toEqual({ success: true });
  });

  it("deletes all tracks for a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.tracks.deleteAll({ layoutId: 1 });
    expect(result).toEqual({ success: true });
  });
});

describe("blocks", () => {
  it("lists blocks for a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.blocks.list({ layoutId: 1 });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Block A");
    expect(result[0].brakingDistance).toBe(2);
  });

  it("creates a block with crash protection settings", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.blocks.create({
      layoutId: 1,
      name: "Block B",
      detectionMethod: "current_sensing",
      brakingDistance: 3,
      speedLimit: 64,
      allowShuntOverride: true,
    });
    expect(result).toEqual({ success: true });
  });

  it("gets a block by id", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.blocks.get({ id: 1 });
    expect(result.name).toBe("Block A");
    expect(result.detectionMethod).toBe("current_sensing");
  });

  it("updates a block state", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.blocks.update({ id: 1, state: "occupied" });
    expect(result).toEqual({ success: true });
  });

  it("deletes a block", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.blocks.delete({ id: 1 });
    expect(result).toEqual({ success: true });
  });
});

describe("signals", () => {
  it("lists signals for a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.signals.list({ layoutId: 1 });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("S1");
    expect(result[0].type).toBe("3_aspect");
  });

  it("creates a signal", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.signals.create({
      layoutId: 1,
      name: "S2",
      type: "4_aspect",
      protectsBlockId: 1,
      x: 100,
      y: 100,
      autoClear: true,
      dccAddress: 5,
    });
    expect(result).toEqual({ success: true });
  });

  it("updates a signal aspect", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.signals.update({ id: 1, aspect: "green" });
    expect(result).toEqual({ success: true });
  });

  it("deletes a signal", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.signals.delete({ id: 1 });
    expect(result).toEqual({ success: true });
  });
});

describe("points", () => {
  it("lists points for a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.points.list({ layoutId: 1 });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("P1");
  });

  it("creates a point", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.points.create({
      layoutId: 1,
      name: "P2",
      x: 300,
      y: 300,
      dccAddress: 2,
    });
    expect(result).toEqual({ success: true });
  });

  it("updates a point position", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.points.update({ id: 1, position: "reverse" });
    expect(result).toEqual({ success: true });
  });

  it("deletes a point", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.points.delete({ id: 1 });
    expect(result).toEqual({ success: true });
  });
});

describe("routes", () => {
  it("lists routes for a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.routes.list({ layoutId: 1 });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Platform 1");
  });

  it("creates a route", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.routes.create({
      layoutId: 1,
      name: "Bay Road",
      description: "Platform 1 to Bay",
      color: "#ef4444",
    });
    expect(result).toEqual({ success: true });
  });

  it("sets a route", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.routes.setRoute({ id: 1 });
    expect(result).toEqual({ success: true });
  });

  it("unsets a route", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.routes.unsetRoute({ id: 1 });
    expect(result).toEqual({ success: true });
  });

  it("deletes a route", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.routes.delete({ id: 1 });
    expect(result).toEqual({ success: true });
  });
});

describe("locos", () => {
  it("lists locos for a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.locos.list({ layoutId: 1 });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Class 66");
    expect(result[0].dccAddress).toBe(3);
  });

  it("creates a DCC loco", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.locos.create({
      layoutId: 1,
      name: "Class 37",
      mode: "dcc",
      dccAddress: 37,
      manufacturer: "Graham Farish",
      model: "N Gauge Class 37",
    });
    expect(result).toEqual({ success: true });
  });

  it("creates a DC loco", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.locos.create({
      layoutId: 1,
      name: "Class 08 Shunter",
      mode: "dc",
    });
    expect(result).toEqual({ success: true });
  });

  it("sets loco speed", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.locos.setSpeed({ id: 1, speed: 64 });
    expect(result).toEqual({ success: true });
  });

  it("sets loco speed with direction change", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.locos.setSpeed({ id: 1, speed: 32, direction: "reverse" });
    expect(result).toEqual({ success: true });
  });

  it("emergency stops all locos on a layout", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.locos.emergencyStop({ layoutId: 1 });
    expect(result).toEqual({ success: true });
  });

  it("deletes a loco", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.locos.delete({ id: 1 });
    expect(result).toEqual({ success: true });
  });
});

describe("route reservation", () => {
  it("sets a route and reserves blocks", async () => {
    const { getRouteById, getBlockById, updateBlock, updateRoute } = await import("./db");
    (getRouteById as any).mockResolvedValueOnce({
      id: 1, layoutId: 1, name: "Platform 1", reservedBlocks: [1, 2], state: "unset",
    });
    (getBlockById as any).mockResolvedValueOnce({ id: 1, layoutId: 1, name: "Block A", state: "clear" });
    (getBlockById as any).mockResolvedValueOnce({ id: 2, layoutId: 1, name: "Block B", state: "clear" });

    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.routes.setRoute({ id: 1 });
    expect(result).toEqual({ success: true });
    expect(updateBlock).toHaveBeenCalledWith(1, { state: "reserved" });
    expect(updateBlock).toHaveBeenCalledWith(2, { state: "reserved" });
    expect(updateRoute).toHaveBeenCalledWith(1, { state: "set" });
  });

  it("rejects setting route when block is occupied", async () => {
    const { getRouteById, getBlockById } = await import("./db");
    (getRouteById as any).mockResolvedValueOnce({
      id: 1, layoutId: 1, name: "Platform 1", reservedBlocks: [1], state: "unset",
    });
    (getBlockById as any).mockResolvedValueOnce({ id: 1, layoutId: 1, name: "Block A", state: "occupied" });

    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.routes.setRoute({ id: 1 })).rejects.toThrow(/occupied/);
  });

  it("rejects setting route when block is already reserved", async () => {
    const { getRouteById, getBlockById } = await import("./db");
    (getRouteById as any).mockResolvedValueOnce({
      id: 1, layoutId: 1, name: "Platform 1", reservedBlocks: [1], state: "unset",
    });
    (getBlockById as any).mockResolvedValueOnce({ id: 1, layoutId: 1, name: "Block A", state: "reserved" });

    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.routes.setRoute({ id: 1 })).rejects.toThrow(/already reserved/);
  });

  it("unsets a route and releases blocks", async () => {
    const { getRouteById, updateBlock, updateRoute } = await import("./db");
    (getRouteById as any).mockResolvedValueOnce({
      id: 1, layoutId: 1, name: "Platform 1", reservedBlocks: [1, 2], state: "set",
    });

    const caller = appRouter.createCaller(createAuthContext());
    const result = await caller.routes.unsetRoute({ id: 1 });
    expect(result).toEqual({ success: true });
    expect(updateBlock).toHaveBeenCalledWith(1, { state: "clear" });
    expect(updateBlock).toHaveBeenCalledWith(2, { state: "clear" });
    expect(updateRoute).toHaveBeenCalledWith(1, { state: "unset" });
  });
});

describe("cross-user authorization", () => {
  async function denyNextLayoutLookup() {
    const { getLayoutById } = await import("./db");
    (getLayoutById as any).mockResolvedValueOnce(null);
  }

  const listCases: Array<[string, (caller: any) => Promise<unknown>]> = [
    ["tracks", caller => caller.tracks.list({ layoutId: 2 })],
    ["blocks", caller => caller.blocks.list({ layoutId: 2 })],
    ["signals", caller => caller.signals.list({ layoutId: 2 })],
    ["points", caller => caller.points.list({ layoutId: 2 })],
    ["routes", caller => caller.routes.list({ layoutId: 2 })],
    ["locomotives", caller => caller.locos.list({ layoutId: 2 })],
  ];

  it.each(listCases)("denies listing another user's %s", async (_name, invoke) => {
    await denyNextLayoutLookup();
    await expect(invoke(appRouter.createCaller(createAuthContext()))).rejects.toThrow(/Layout not found/);
  });

  const createCases: Array<[string, (caller: any) => Promise<unknown>]> = [
    ["tracks", caller => caller.tracks.create({ layoutId: 2, type: "straight", x: 0, y: 0 })],
    ["blocks", caller => caller.blocks.create({ layoutId: 2, name: "Foreign block" })],
    ["signals", caller => caller.signals.create({ layoutId: 2, name: "Foreign signal", type: "2_aspect", x: 0, y: 0 })],
    ["points", caller => caller.points.create({ layoutId: 2, name: "Foreign point", x: 0, y: 0 })],
    ["routes", caller => caller.routes.create({ layoutId: 2, name: "Foreign route" })],
    ["locomotives", caller => caller.locos.create({ layoutId: 2, name: "Foreign loco", mode: "dcc" })],
  ];

  it.each(createCases)("denies creating another user's %s", async (_name, invoke) => {
    await denyNextLayoutLookup();
    await expect(invoke(appRouter.createCaller(createAuthContext()))).rejects.toThrow(/Layout not found/);
  });

  const updateCases: Array<[string, (caller: any) => Promise<unknown>]> = [
    ["track", caller => caller.tracks.update({ id: 1, x: 10 })],
    ["block", caller => caller.blocks.update({ id: 1, name: "Changed" })],
    ["signal", caller => caller.signals.update({ id: 1, name: "Changed" })],
    ["point", caller => caller.points.update({ id: 1, name: "Changed" })],
    ["route", caller => caller.routes.update({ id: 1, name: "Changed" })],
    ["locomotive", caller => caller.locos.update({ id: 1, name: "Changed" })],
  ];

  it.each(updateCases)("denies updating another user's %s", async (_name, invoke) => {
    await denyNextLayoutLookup();
    await expect(invoke(appRouter.createCaller(createAuthContext()))).rejects.toThrow(/Layout not found/);
  });

  const deleteCases: Array<[string, (caller: any) => Promise<unknown>]> = [
    ["track", caller => caller.tracks.delete({ id: 1 })],
    ["block", caller => caller.blocks.delete({ id: 1 })],
    ["signal", caller => caller.signals.delete({ id: 1 })],
    ["point", caller => caller.points.delete({ id: 1 })],
    ["route", caller => caller.routes.delete({ id: 1 })],
    ["locomotive", caller => caller.locos.delete({ id: 1 })],
  ];

  it.each(deleteCases)("denies deleting another user's %s", async (_name, invoke) => {
    await denyNextLayoutLookup();
    await expect(invoke(appRouter.createCaller(createAuthContext()))).rejects.toThrow(/Layout not found/);
  });

  it("denies setting and unsetting another user's route", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await denyNextLayoutLookup();
    await expect(caller.routes.setRoute({ id: 1 })).rejects.toThrow(/Layout not found/);
    await denyNextLayoutLookup();
    await expect(caller.routes.unsetRoute({ id: 1 })).rejects.toThrow(/Layout not found/);
  });

  it("denies changing another user's locomotive state", async () => {
    await denyNextLayoutLookup();
    await expect(appRouter.createCaller(createAuthContext()).locos.setSpeed({ id: 1, speed: 20 })).rejects.toThrow(/Layout not found/);
  });

  it("denies emergency stop against another user's layout", async () => {
    await denyNextLayoutLookup();
    await expect(appRouter.createCaller(createAuthContext()).locos.emergencyStop({ layoutId: 2 })).rejects.toThrow(/Layout not found/);
  });

  it("rejects a route requirement that belongs to a different owned layout", async () => {
    const { getPointById, getLayoutById } = await import("./db");
    (getPointById as any).mockResolvedValueOnce({ id: 22, layoutId: 2 });
    (getLayoutById as any)
      .mockResolvedValueOnce({ id: 1, userId: 1 })
      .mockResolvedValueOnce({ id: 2, userId: 1 });
    await expect(appRouter.createCaller(createAuthContext()).routes.create({
      layoutId: 1, name: "Invalid cross-layout route", pointSequence: [{ pointId: 22, position: "normal" }],
    })).rejects.toThrow(/belongs to another layout/);
  });

  it("rejects a signal protecting a block from another layout", async () => {
    const { getBlockById, getLayoutById } = await import("./db");
    (getBlockById as any).mockResolvedValueOnce({ id: 22, layoutId: 2 });
    (getLayoutById as any)
      .mockResolvedValueOnce({ id: 1, userId: 1 })
      .mockResolvedValueOnce({ id: 2, userId: 1 });
    await expect(appRouter.createCaller(createAuthContext()).signals.create({
      layoutId: 1, name: "Invalid signal", type: "2_aspect", x: 0, y: 0, protectsBlockId: 22,
    })).rejects.toThrow(/belongs to another layout/);
  });
});

describe("input validation", () => {
  it("rejects empty layout name", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.layouts.create({ name: "", mode: "dcc" })).rejects.toThrow();
  });

  it("rejects invalid control mode", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.layouts.create({ name: "Test", mode: "invalid" as any })).rejects.toThrow();
  });

  it("rejects speed above 128", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.locos.setSpeed({ id: 1, speed: 200 })).rejects.toThrow();
  });

  it("rejects negative speed", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.locos.setSpeed({ id: 1, speed: -1 })).rejects.toThrow();
  });

  it("rejects invalid signal type", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.signals.create({
      layoutId: 1, name: "Bad", type: "invalid" as any, x: 0, y: 0,
    })).rejects.toThrow();
  });

  it("rejects invalid block detection method", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.blocks.create({
      layoutId: 1, name: "Bad", detectionMethod: "invalid" as any,
    })).rejects.toThrow();
  });
});
