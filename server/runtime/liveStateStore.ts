import type { PointPosition } from "../../shared/control/hardware";
import type {
  ConnectionState,
  Observation,
  ObservationQuality,
  SignalAspect,
} from "../../shared/control/state";

export type DetectionState =
  | "clear"
  | "occupied"
  | "unknown"
  | "stale"
  | "fault"
  | "unmonitored";
export type TurnoutAssurance = "proved" | "assumed" | "manual" | "none";

export interface LiveTurnoutState {
  commanded: PointPosition | null;
  observed: PointPosition | "moving" | "unknown" | "fault";
  assurance: TurnoutAssurance;
  quality: ObservationQuality;
  acceptedAt: Date | null;
  expiresAt: Date | null;
}

export interface LiveSignalState {
  derived: SignalAspect;
  commanded: SignalAspect;
  observed: SignalAspect | "unknown" | "fault";
  quality: ObservationQuality;
}

export class LiveStateStore {
  private readonly detections = new Map<string, Observation<DetectionState>>();
  private readonly turnouts = new Map<string, LiveTurnoutState>();
  private readonly signals = new Map<string, LiveSignalState>();
  private readonly connections = new Map<string, ConnectionState>();
  private epoch = 1;

  currentEpoch(): number {
    return this.epoch;
  }
  detection(id: string): Observation<DetectionState> {
    return (
      this.detections.get(id) ?? {
        value: "unknown",
        quality: "unknown",
        observedAt: null,
      }
    );
  }
  setDetection(id: string, observation: Observation<DetectionState>): void {
    this.detections.set(id, observation);
  }
  turnout(id: string): LiveTurnoutState {
    return (
      this.turnouts.get(id) ?? {
        commanded: null,
        observed: "unknown",
        assurance: "none",
        quality: "unknown",
        acceptedAt: null,
        expiresAt: null,
      }
    );
  }
  setTurnout(id: string, state: LiveTurnoutState): void {
    this.turnouts.set(id, state);
  }
  signal(id: string): LiveSignalState {
    return (
      this.signals.get(id) ?? {
        derived: "red",
        commanded: "red",
        observed: "unknown",
        quality: "unknown",
      }
    );
  }
  setSignal(id: string, state: LiveSignalState): void {
    this.signals.set(id, state);
  }
  connection(id: string): ConnectionState {
    return this.connections.get(id) ?? "disconnected";
  }
  setConnection(id: string, state: ConnectionState): void {
    this.connections.set(id, state);
  }

  isDetectionClear(id: string): boolean {
    const observation = this.detection(id);
    return observation.quality === "current" && observation.value === "clear";
  }

  expireTurnoutAcceptances(now: Date): void {
    for (const [id, state] of this.turnouts)
      if (state.expiresAt && state.expiresAt <= now)
        this.turnouts.set(id, {
          ...state,
          assurance: "none",
          quality: "stale",
        });
  }

  enterRestrictedEpoch(reason: "restart" | "disconnect" | "conflict"): void {
    this.epoch += 1;
    for (const [id, observation] of this.detections)
      this.detections.set(id, {
        ...observation,
        quality: "disconnected",
        value: "unknown",
        detail: `Invalidated after ${reason}`,
      });
    for (const [id, state] of this.turnouts)
      this.turnouts.set(id, {
        ...state,
        assurance: "none",
        quality: "disconnected",
        acceptedAt: null,
        expiresAt: null,
      });
    for (const [id, state] of this.signals)
      this.signals.set(id, {
        ...state,
        derived: "red",
        commanded: "red",
        quality: "disconnected",
      });
  }
}
