import type { Direction, PointPosition } from "./hardware";
import type { CommandAcknowledgement, HardwareFeedback } from "./hardware";
import type { ConnectionState, SignalAspect } from "./state";

export interface PortCommandContext {
  commandId: string;
  layoutId: number;
  issuedAt: Date;
  timeoutMs: number;
}
export interface TractionCommandPort {
  setLocomotiveSpeed(
    context: PortCommandContext,
    locomotiveId: number,
    speed: number,
    direction?: Direction
  ): Promise<CommandAcknowledgement>;
}
export interface DistrictPowerPort {
  setDistrictPower(
    context: PortCommandContext,
    districtId: string,
    enabled: boolean,
    level: number,
    direction?: Direction
  ): Promise<CommandAcknowledgement>;
}
export interface EmergencyStopPort {
  emergencyStop(
    context: PortCommandContext,
    reason: string
  ): Promise<CommandAcknowledgement>;
}
export interface TurnoutCommandPort {
  setTurnout(
    context: PortCommandContext,
    turnoutId: string,
    position: PointPosition
  ): Promise<CommandAcknowledgement>;
}
export interface SignalOutputPort {
  setSignalAspect(
    context: PortCommandContext,
    signalId: string,
    aspect: SignalAspect
  ): Promise<CommandAcknowledgement>;
}
export interface FeedbackPort {
  subscribe(listener: (feedback: HardwareFeedback) => void): () => void;
}
export interface OccupancyFeedbackPort extends FeedbackPort {}
export interface TurnoutFeedbackPort extends FeedbackPort {}
export interface SignalFeedbackPort extends FeedbackPort {}
export interface ConnectionHealthPort {
  connectionState(layoutId: number): Promise<ConnectionState>;
  subscribeConnection(
    listener: (layoutId: number, state: ConnectionState) => void
  ): () => void;
}

export interface CapabilityAdapter {
  id: string;
  traction?: TractionCommandPort;
  districtPower?: DistrictPowerPort;
  emergencyStop?: EmergencyStopPort;
  turnouts?: TurnoutCommandPort;
  signals?: SignalOutputPort;
  occupancyFeedback?: OccupancyFeedbackPort;
  turnoutFeedback?: TurnoutFeedbackPort;
  signalFeedback?: SignalFeedbackPort;
  connectionHealth?: ConnectionHealthPort;
}
