import type { SignalAspect } from "../../../shared/control/state";
import type { ActiveRoute } from "../interlocking/routeMachine";
import type { LiveStateStore } from "../../runtime/liveStateStore";

export type SemanticAuthority = "stop" | "proceed";
export interface SignalDecision {
  authority: SemanticAuthority;
  aspect: SignalAspect;
  reason: string;
  routeId?: string;
}

export function deriveSignalDecision(
  active: ActiveRoute | undefined,
  live: LiveStateStore,
  nextSignalProceed = false
): SignalDecision {
  if (!active || active.state !== "signal_cleared")
    return {
      authority: "stop",
      aspect: "red",
      reason: "No locked route supports proceed",
    };
  const restrictive = [
    ...active.route.detectionSectionIds,
    ...active.route.protectionZoneIds,
  ].find(id => !live.isDetectionClear(id));
  if (restrictive)
    return {
      authority: "stop",
      aspect: "red",
      reason: `${restrictive} is occupied or uncertain`,
      routeId: active.route.id,
    };
  return {
    authority: "proceed",
    aspect: nextSignalProceed ? "green" : "yellow",
    reason: "Locked route and current clear observations support movement",
    routeId: active.route.id,
  };
}
