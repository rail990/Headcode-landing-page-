export type LayoutMode = "dc" | "dcc" | "hybrid";

export type ObservationQuality =
  | "unknown"
  | "current"
  | "stale"
  | "fault"
  | "disconnected";

export type BlockOccupancy = "clear" | "occupied" | "unknown" | "stale" | "fault";
export type PointCondition = "normal" | "reverse" | "moving" | "unknown" | "unproved" | "fault";
export type RouteCondition = "unset" | "setting" | "set" | "locked" | "occupied" | "releasing" | "fault";
export type SignalAspect = "red" | "yellow" | "double_yellow" | "green";
export type ObservedSignalAspect = SignalAspect | "unknown" | "fault";
export type ConnectionState = "connected" | "degraded" | "disconnected" | "fault";
export type CommandStatus = "accepted" | "acknowledged" | "rejected" | "timed_out" | "failed";

export interface Observation<T> {
  value: T;
  quality: ObservationQuality;
  observedAt: Date | null;
  detail?: string;
}

export const isOccupancyRestrictive = (occupancy: BlockOccupancy): boolean => occupancy !== "clear";
export const isPointProved = (condition: PointCondition): boolean => condition === "normal" || condition === "reverse";
export const isConnectionRestrictive = (state: ConnectionState): boolean => state !== "connected";
export const isCommandFailure = (status: CommandStatus): boolean => status === "rejected" || status === "timed_out" || status === "failed";
export const restrictiveSignalAspect: SignalAspect = "red";

export function normalizeObservation<T>(observation: Observation<T>, now: Date, staleAfterMs: number): Observation<T> {
  if (observation.quality !== "current" || observation.observedAt === null) return observation;
  if (now.getTime() - observation.observedAt.getTime() <= staleAfterMs) return observation;
  return { ...observation, quality: "stale", detail: observation.detail ?? "Feedback is stale" };
}
