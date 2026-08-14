import { describe, expect, it, vi } from "vitest";
import type { PhysicalLayoutTopology } from "../shared/domain/layoutTopology";
import { validateTopology } from "./domain/topology/validator";
import { findPaths } from "./domain/topology/traversal";
import {
  compileRoute,
  deriveRouteConflicts,
  generateRoutes,
} from "./domain/interlocking/routeCompiler";
import { LiveStateStore } from "./runtime/liveStateStore";
import { InterlockingEngine } from "./domain/interlocking/routeMachine";
import { deriveSignalDecision } from "./domain/signalling/aspectEngine";
import { assessMovement } from "./domain/protection/movementProtection";
import { DriverRegistry } from "./hardware/driverRegistry";
import { ResynchronizationCoordinator } from "./runtime/resynchronization";
import {
  SimulationClock,
  SimulationDriver,
} from "./hardware/adapters/simulation/SimulationDriver";
import { ControlCoordinator } from "./application/controlCoordinator";
import { InMemoryControlEventLog } from "./runtime/eventLog";

const now = new Date("2026-08-14T12:00:00Z");
const clear = {
  value: "clear" as const,
  quality: "current" as const,
  observedAt: now,
};

function topology(): PhysicalLayoutTopology {
  return {
    layoutId: 7,
    revision: 3,
    name: "Proof railway",
    mode: "hybrid",
    nodes: [
      {
        id: "west",
        kind: "boundary",
        portIds: ["west:p"],
        visual: { x: 0, y: 0 },
      },
      {
        id: "joint",
        kind: "plain",
        portIds: ["joint:w", "joint:e"],
        visual: { x: 1, y: 0 },
      },
      {
        id: "points",
        kind: "turnout",
        portIds: ["points:c", "points:n", "points:r"],
        visual: { x: 2, y: 0 },
      },
      {
        id: "east",
        kind: "boundary",
        portIds: ["east:p"],
        visual: { x: 3, y: 0 },
      },
      {
        id: "yard",
        kind: "buffer_stop",
        portIds: ["yard:p"],
        visual: { x: 3, y: 1 },
      },
    ],
    ports: [
      "west:p",
      "joint:w",
      "joint:e",
      "points:c",
      "points:n",
      "points:r",
      "east:p",
      "yard:p",
    ].map(id => ({ id, nodeId: id.split(":")[0] })),
    segments: [
      {
        id: "approach",
        portA: "west:p",
        portB: "joint:w",
        bidirectional: true,
      },
      {
        id: "main-in",
        portA: "joint:e",
        portB: "points:c",
        bidirectional: true,
      },
      { id: "main", portA: "points:n", portB: "east:p", bidirectional: true },
      { id: "siding", portA: "points:r", portB: "yard:p", bidirectional: true },
    ],
    turnouts: [
      {
        id: "T1",
        nodeId: "points",
        commonPortId: "points:c",
        normalPortId: "points:n",
        reversePortId: "points:r",
        policy: { mode: "proved", commandTimeoutMs: 1000 },
      },
    ],
    crossings: [],
    detectionSections: [
      {
        id: "D1",
        name: "Approach",
        segmentIds: ["approach", "main-in"],
        monitoring: "detected",
      },
      { id: "D2", name: "Main", segmentIds: ["main"], monitoring: "detected" },
      {
        id: "D3",
        name: "Siding",
        segmentIds: ["siding"],
        monitoring: "detected",
      },
    ],
    signallingSections: [
      {
        id: "S1",
        name: "West to junction",
        segmentIds: ["approach", "main-in"],
      },
      { id: "S2", name: "Main line", segmentIds: ["main"] },
    ],
    powerDistricts: [
      {
        id: "P-DCC",
        name: "DCC main",
        segmentIds: ["approach", "main-in", "main"],
        tractionMode: "dcc",
      },
      {
        id: "P-DC",
        name: "DC siding",
        segmentIds: ["siding"],
        tractionMode: "dc",
      },
    ],
    protectionZones: [],
    signals: [
      {
        id: "SIG-W",
        name: "West starter",
        atPortId: "west:p",
        protectsTowardPortId: "joint:w",
        presentation: "three_aspect",
      },
    ],
  };
}

describe("authoritative topology", () => {
  it("validates a connected hybrid physical layout", () =>
    expect(validateTopology(topology())).toEqual({ valid: true, issues: [] }));
  it("rejects references to missing track", () => {
    const invalid = topology();
    invalid.detectionSections[0].segmentIds.push("missing");
    expect(validateTopology(invalid).issues).toContainEqual(
      expect.objectContaining({ code: "missing_segment" })
    );
  });
  it("rejects ambiguous port wiring", () => {
    const invalid = topology();
    invalid.segments.push({
      id: "extra",
      portA: "west:p",
      portB: "east:p",
      bidirectional: true,
    });
    expect(validateTopology(invalid).issues).toContainEqual(
      expect.objectContaining({ code: "ambiguous_port" })
    );
  });
  it("keeps DC, DCC and Hybrid as vendor-neutral power concepts", () =>
    expect(topology().powerDistricts.map(d => d.tractionMode)).toEqual([
      "dcc",
      "dc",
    ]));
  it("traverses turnout legs and derives their required position", () => {
    const paths = findPaths(topology(), "west:p", "yard:p");
    expect(paths[0]).toContainEqual(
      expect.objectContaining({
        turnoutRequirement: { turnoutId: "T1", position: "reverse" },
      })
    );
  });
});

describe("route compilation and conflicts", () => {
  it("compiles an ordered route tied to its topology revision", () => {
    const route = compileRoute(topology(), "main-route", "west:p", "east:p");
    expect(route).toMatchObject({
      topologyRevision: 3,
      segmentIds: ["approach", "main-in", "main"],
      requiredTurnouts: [{ turnoutId: "T1", position: "normal" }],
    });
    expect(route.detectionSectionIds).toEqual(["D1", "D2"]);
  });
  it("derives conflicts from shared track and incompatible turnout positions", () => {
    const main = compileRoute(topology(), "main", "west:p", "east:p");
    const siding = compileRoute(topology(), "siding", "west:p", "yard:p");
    const [withMain, withSiding] = deriveRouteConflicts([main, siding]);
    expect(withMain.conflictRouteIds).toEqual(["siding"]);
    expect(withSiding.conflictRouteIds).toEqual(["main"]);
  });
  it("generates owner-reviewable routes from signals to boundaries", () =>
    expect(
      generateRoutes(topology()).some(
        route => route.destinationPortId === "east:p"
      )
    ).toBe(true));
});

describe("restrictive interlocking and signalling", () => {
  function setup() {
    const live = new LiveStateStore();
    live.setDetection("D1", clear);
    live.setDetection("D2", clear);
    live.setTurnout("T1", {
      commanded: "normal",
      observed: "normal",
      assurance: "proved",
      quality: "current",
      acceptedAt: now,
      expiresAt: null,
    });
    const route = compileRoute(topology(), "main", "west:p", "east:p");
    return {
      live,
      route,
      engine: new InterlockingEngine(live, new Map([[route.id, route]])),
    };
  }
  it.each(["unknown", "stale", "fault", "unmonitored"] as const)(
    "never treats %s occupancy as clear",
    state => {
      const { live, engine } = setup();
      live.setDetection("D1", {
        value: state,
        quality: state === "unmonitored" ? "unknown" : state,
        observedAt: now,
      });
      expect(engine.request("main")).toMatchObject({
        state: "failed",
        detail: expect.stringContaining("not currently clear"),
      });
    }
  );
  it("locks a proved turnout before deriving proceed", () => {
    const { live, engine } = setup();
    expect(engine.request("main").state).toBe("commanding_points");
    expect(
      engine.acceptTurnouts(
        "main",
        new Map([["T1", { mode: "proved", commandTimeoutMs: 1000 }]]),
        now
      ).state
    ).toBe("locked");
    const active = engine.clearSignal("main");
    expect(deriveSignalDecision(active, live)).toMatchObject({
      authority: "proceed",
      aspect: "yellow",
    });
    expect(() => engine.assertTurnoutCommandAllowed("T1", undefined)).toThrow(
      /locked/
    );
  });
  it("keeps assumed position distinct from proof", () => {
    const { live, engine } = setup();
    live.setTurnout("T1", {
      commanded: "normal",
      observed: "unknown",
      assurance: "assumed",
      quality: "current",
      acceptedAt: now,
      expiresAt: null,
    });
    engine.request("main");
    expect(
      engine.acceptTurnouts(
        "main",
        new Map([
          [
            "T1",
            { mode: "assumed", settlingTimeMs: 250, commandTimeoutMs: 1000 },
          ],
        ]),
        now
      ).state
    ).toBe("locked");
    expect(live.turnout("T1").assurance).toBe("assumed");
  });
  it("expires manual confirmation", () => {
    const { live, engine } = setup();
    live.setTurnout("T1", {
      commanded: null,
      observed: "normal",
      assurance: "manual",
      quality: "current",
      acceptedAt: now,
      expiresAt: new Date(now.getTime() - 1),
    });
    engine.request("main");
    expect(
      engine.acceptTurnouts(
        "main",
        new Map([["T1", { mode: "manual", confirmationTimeoutMs: 1000 }]]),
        now
      ).state
    ).toBe("failed");
  });
  it("retains a route through occupied or uncertain track", () => {
    const { live, engine } = setup();
    engine.request("main");
    engine.acceptTurnouts(
      "main",
      new Map([["T1", { mode: "proved", commandTimeoutMs: 1000 }]]),
      now
    );
    engine.clearSignal("main");
    engine.enter("main", "D1");
    live.setDetection("D1", {
      value: "occupied",
      quality: "current",
      observedAt: now,
    });
    expect(engine.release("main").state).toBe("releasing");
    expect(engine.lockOwner("T1")).toBe("main");
  });
  it("applies minimal approach locking after signal clearance", () => {
    const { engine } = setup();
    engine.request("main");
    engine.acceptTurnouts(
      "main",
      new Map([["T1", { mode: "proved", commandTimeoutMs: 1000 }]]),
      now
    );
    engine.clearSignal("main");
    expect(engine.cancel("main").state).toBe("approach_locked");
    expect(engine.lockOwner("T1")).toBe("main");
  });
  it("does not permit movement without authority or through an emergency latch", () => {
    const stop = {
      authority: "stop" as const,
      aspect: "red" as const,
      reason: "No route",
    };
    expect(
      assessMovement({ layoutId: 7, targetId: "3", speed: 20 }, stop, false)
        .permitted
    ).toBe(false);
    expect(
      assessMovement(
        { layoutId: 7, targetId: "3", speed: 20 },
        { ...stop, authority: "proceed" },
        true
      ).permitted
    ).toBe(false);
  });
});

describe("hardware-neutral runtime", () => {
  it("latches emergency stop against non-zero traction", () => {
    const registry = new DriverRegistry();
    registry.latchEmergencyStop(7);
    expect(() => registry.assertTractionPermitted(7, 1)).toThrow(/latched/);
    registry.assertTractionPermitted(7, 0);
  });
  it("requires explicit resynchronisation acknowledgement", () => {
    const live = new LiveStateStore();
    const sync = new ResynchronizationCoordinator(live);
    sync.connectionChanged("sim", "connected");
    expect(sync.mayClearSignals()).toBe(false);
    sync.snapshotCollected(true);
    expect(sync.mayClearSignals()).toBe(false);
    sync.acknowledge();
    expect(sync.mayClearSignals()).toBe(true);
    sync.restart();
    expect(sync.mayClearSignals()).toBe(false);
  });
  it("uses deterministic simulation feedback for movement and emergency stop", async () => {
    const clock = new SimulationClock(now);
    const driver = new SimulationDriver(7, clock);
    const listener = vi.fn();
    driver.subscribe(listener);
    driver.addTrain({
      id: "train",
      locomotiveId: 12,
      detectionPath: ["D1", "D2"],
      pathIndex: 0,
      speed: 0,
      direction: "forward",
    });
    await driver.setLocomotiveSpeed(
      { commandId: "c1", layoutId: 7, issuedAt: now, timeoutMs: 1000 },
      12,
      20
    );
    clock.advance(1000);
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "detection_section",
        detectionSectionId: "D2",
        observation: expect.objectContaining({ value: "occupied" }),
      })
    );
    await driver.emergencyStop.emergencyStop(
      { commandId: "c2", layoutId: 7, issuedAt: now, timeoutMs: 1000 },
      "Operator stop"
    );
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({ type: "fault", code: "emergency_stop" })
    );
  });
  it("simulates connection and command failures without bypassing the port boundary", async () => {
    const driver = new SimulationDriver(7);
    driver.disconnect();
    const result = await driver.setTurnout(
      { commandId: "c", layoutId: 7, issuedAt: now, timeoutMs: 1000 },
      "T1",
      "normal"
    );
    expect(result.status).toBe("failed");
  });
  it("routes simulation traction through movement protection rather than a second control path", async () => {
    const live = new LiveStateStore();
    live.setDetection("D1", clear);
    live.setDetection("D2", clear);
    live.setTurnout("T1", {
      commanded: "normal",
      observed: "normal",
      assurance: "proved",
      quality: "current",
      acceptedAt: now,
      expiresAt: null,
    });
    const route = compileRoute(topology(), "main", "west:p", "east:p");
    const interlocking = new InterlockingEngine(
      live,
      new Map([[route.id, route]])
    );
    const simulator = new SimulationDriver(7);
    simulator.addTrain({
      id: "train",
      locomotiveId: 12,
      detectionPath: ["D1", "D2"],
      pathIndex: 0,
      speed: 0,
      direction: "forward",
    });
    const registry = new DriverRegistry();
    registry.register(simulator);
    const audit = new InMemoryControlEventLog();
    const coordinator = new ControlCoordinator(
      7,
      interlocking,
      live,
      registry,
      audit,
      () => now
    );
    await expect(
      coordinator.setLocomotiveSpeed("simulation", "main", 12, 20)
    ).rejects.toThrow(/No proceed movement authority/);
    expect(audit.forLayout(7)).toContainEqual(
      expect.objectContaining({
        type: "protection",
        detail: "No proceed movement authority",
      })
    );
  });
});
