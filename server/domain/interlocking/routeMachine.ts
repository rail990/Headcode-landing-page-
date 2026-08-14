import type { TurnoutAcceptancePolicy } from "../../../shared/domain/layoutTopology";
import type { CompiledRoute } from "./routeCompiler";
import { LiveStateStore } from "../../runtime/liveStateStore";

export type RouteRuntimeState =
  | "requested"
  | "validating"
  | "commanding_points"
  | "waiting_for_acceptance"
  | "locked"
  | "signal_cleared"
  | "in_use"
  | "approach_locked"
  | "releasing"
  | "released"
  | "failed"
  | "cancelled"
  | "fault";

export interface ActiveRoute {
  route: CompiledRoute;
  state: RouteRuntimeState;
  detail?: string;
  occupiedSections: Set<string>;
}

export class InterlockingEngine {
  private readonly active = new Map<string, ActiveRoute>();
  private readonly trackLocks = new Map<string, string>();
  private readonly turnoutLocks = new Map<string, string>();

  constructor(
    private readonly live: LiveStateStore,
    private readonly routeCatalog: Map<string, CompiledRoute>
  ) {}

  route(id: string): ActiveRoute | undefined {
    return this.active.get(id);
  }
  lockOwner(resourceId: string): string | undefined {
    return this.trackLocks.get(resourceId) ?? this.turnoutLocks.get(resourceId);
  }

  request(routeId: string): ActiveRoute {
    const route = this.routeCatalog.get(routeId);
    if (!route) throw new Error(`Unknown route ${routeId}`);
    const active: ActiveRoute = {
      route,
      state: "requested",
      occupiedSections: new Set(),
    };
    this.active.set(routeId, active);
    active.state = "validating";
    const conflict = route.conflictRouteIds.find(id => {
      const state = this.active.get(id)?.state;
      return state && !["released", "cancelled", "failed"].includes(state);
    });
    if (conflict)
      return this.fail(active, `Conflicting route ${conflict} is active`);
    const uncleared = [
      ...route.detectionSectionIds,
      ...route.protectionZoneIds,
    ].find(id => !this.live.isDetectionClear(id));
    if (uncleared)
      return this.fail(
        active,
        `Protected section ${uncleared} is not currently clear`
      );
    const lockedResource = [
      ...route.segmentIds,
      ...route.protectionZoneIds,
    ].find(id => this.trackLocks.has(id));
    const lockedTurnout = route.requiredTurnouts.find(item =>
      this.turnoutLocks.has(item.turnoutId)
    );
    if (lockedResource || lockedTurnout)
      return this.fail(active, `A required resource is already locked`);
    for (const id of [...route.segmentIds, ...route.protectionZoneIds])
      this.trackLocks.set(id, route.id);
    for (const requirement of route.requiredTurnouts)
      this.turnoutLocks.set(requirement.turnoutId, route.id);
    active.state = route.requiredTurnouts.length
      ? "commanding_points"
      : "locked";
    return active;
  }

  beginAcceptance(routeId: string): ActiveRoute {
    const active = this.requireState(routeId, ["commanding_points"]);
    active.state = "waiting_for_acceptance";
    return active;
  }

  acceptTurnouts(
    routeId: string,
    policies: Map<string, TurnoutAcceptancePolicy>,
    now: Date
  ): ActiveRoute {
    const active = this.requireState(routeId, [
      "commanding_points",
      "waiting_for_acceptance",
    ]);
    for (const requirement of active.route.requiredTurnouts) {
      const policy = policies.get(requirement.turnoutId);
      const state = this.live.turnout(requirement.turnoutId);
      const matching = state.observed === requirement.position;
      const accepted =
        policy?.mode === "proved"
          ? matching &&
            state.assurance === "proved" &&
            state.quality === "current"
          : policy?.mode === "assumed"
            ? state.commanded === requirement.position &&
              state.assurance === "assumed" &&
              state.quality === "current"
            : policy?.mode === "manual"
              ? matching &&
                state.assurance === "manual" &&
                state.quality === "current" &&
                (!state.expiresAt || state.expiresAt > now)
              : false;
      if (!accepted)
        return this.fail(
          active,
          `Turnout ${requirement.turnoutId} is not accepted as ${requirement.position}`
        );
    }
    active.state = "locked";
    return active;
  }

  clearSignal(routeId: string): ActiveRoute {
    const active = this.requireState(routeId, ["locked"]);
    const uncertain = [
      ...active.route.detectionSectionIds,
      ...active.route.protectionZoneIds,
    ].find(id => !this.live.isDetectionClear(id));
    if (uncertain)
      return this.fail(
        active,
        `Section ${uncertain} became restrictive before signal clearance`
      );
    active.state = "signal_cleared";
    return active;
  }

  enter(routeId: string, detectionSectionId: string): ActiveRoute {
    const active = this.requireState(routeId, [
      "signal_cleared",
      "approach_locked",
      "in_use",
    ]);
    if (!active.route.detectionSectionIds.includes(detectionSectionId))
      return this.fail(active, `Unexpected occupancy in ${detectionSectionId}`);
    active.occupiedSections.add(detectionSectionId);
    active.state = "in_use";
    return active;
  }

  cancel(routeId: string): ActiveRoute {
    const active = this.requireState(routeId, [
      "requested",
      "validating",
      "commanding_points",
      "waiting_for_acceptance",
      "locked",
      "signal_cleared",
    ]);
    if (active.state === "signal_cleared") {
      active.state = "approach_locked";
      return active;
    }
    active.state = "cancelled";
    this.releaseLocks(active);
    return active;
  }

  release(routeId: string): ActiveRoute {
    const active = this.requireState(routeId, [
      "in_use",
      "approach_locked",
      "releasing",
    ]);
    active.state = "releasing";
    const restrictive = [
      ...active.route.detectionSectionIds,
      ...active.route.protectionZoneIds,
    ].find(id => !this.live.isDetectionClear(id));
    if (restrictive) {
      active.detail = `Cannot release while ${restrictive} is occupied or uncertain`;
      return active;
    }
    active.state = "released";
    this.releaseLocks(active);
    return active;
  }

  assertTurnoutCommandAllowed(
    turnoutId: string,
    routeId: string | undefined
  ): void {
    const owner = this.turnoutLocks.get(turnoutId);
    if (owner && owner !== routeId)
      throw new Error(`Turnout ${turnoutId} is locked by route ${owner}`);
  }

  faultAll(detail: string): void {
    for (const active of this.active.values())
      if (!["released", "cancelled", "failed"].includes(active.state)) {
        active.state = "fault";
        active.detail = detail;
      }
  }

  private requireState(id: string, states: RouteRuntimeState[]): ActiveRoute {
    const active = this.active.get(id);
    if (!active || !states.includes(active.state))
      throw new Error(
        `Route ${id} cannot perform that transition from ${active?.state ?? "absent"}`
      );
    return active;
  }
  private fail(active: ActiveRoute, detail: string): ActiveRoute {
    active.state = "failed";
    active.detail = detail;
    this.releaseLocks(active);
    return active;
  }
  private releaseLocks(active: ActiveRoute): void {
    for (const id of [
      ...active.route.segmentIds,
      ...active.route.protectionZoneIds,
    ])
      if (this.trackLocks.get(id) === active.route.id)
        this.trackLocks.delete(id);
    for (const { turnoutId } of active.route.requiredTurnouts)
      if (this.turnoutLocks.get(turnoutId) === active.route.id)
        this.turnoutLocks.delete(turnoutId);
  }
}
