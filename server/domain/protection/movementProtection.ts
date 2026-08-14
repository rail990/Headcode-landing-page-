import type { SignalDecision } from "../signalling/aspectEngine";

export interface MovementRequest {
  layoutId: number;
  targetId: string;
  speed: number;
  currentDetectionSectionId?: string;
}
export interface MovementProtectionDecision {
  permitted: boolean;
  maximumSpeed: number;
  reason: string;
}

export function assessMovement(
  request: MovementRequest,
  signal: SignalDecision,
  emergencyStopLatched: boolean
): MovementProtectionDecision {
  if (emergencyStopLatched && request.speed > 0)
    return {
      permitted: false,
      maximumSpeed: 0,
      reason: "Emergency stop is latched",
    };
  if (request.speed > 0 && signal.authority !== "proceed")
    return {
      permitted: false,
      maximumSpeed: 0,
      reason: "No proceed movement authority",
    };
  return {
    permitted: true,
    maximumSpeed: request.speed,
    reason: "Command is within the current movement authority",
  };
}
