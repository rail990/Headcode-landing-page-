import type { Direction, PointPosition } from "./hardware";
import type { SignalAspect } from "./state";

export type ApplicationControlCommand =
  | { type: "set_locomotive_speed"; layoutId: number; locomotiveId: number; speed: number; direction?: Direction }
  | { type: "emergency_stop"; layoutId: number; reason: string }
  | { type: "set_point"; layoutId: number; pointId: number; position: PointPosition }
  | { type: "request_signal_aspect"; layoutId: number; signalId: number; aspect: SignalAspect };

export interface ControlCommandContext {
  userId: number;
  requestedAt: Date;
}

export interface ControlCommandResult {
  accepted: boolean;
  commandId: string;
  detail?: string;
}

export interface ControlCommandHandler {
  execute(command: ApplicationControlCommand, context: ControlCommandContext): Promise<ControlCommandResult>;
}
