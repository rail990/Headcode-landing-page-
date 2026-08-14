import type {
  BlockOccupancy,
  CommandStatus,
  ConnectionState,
  LayoutMode,
  Observation,
  PointCondition,
  SignalAspect,
} from "./state";

export type Direction = "forward" | "reverse";
export type PointPosition = "normal" | "reverse";

interface CommandBase {
  commandId: string;
  layoutId: number;
  issuedAt: Date;
  timeoutMs: number;
}

export type HardwareCommand =
  | (CommandBase & {
      type: "set_locomotive_speed";
      locomotiveId: number;
      speed: number;
      direction?: Direction;
    })
  | (CommandBase & { type: "emergency_stop"; reason: string })
  | (CommandBase & {
      type: "set_point";
      pointId: number;
      position: PointPosition;
    })
  | (CommandBase & {
      type: "set_signal_aspect";
      signalId: number;
      aspect: SignalAspect;
    });

export interface CommandAcknowledgement {
  commandId: string;
  status: CommandStatus;
  acknowledgedAt: Date | null;
  detail?: string;
}

export type HardwareFeedback =
  | {
      type: "connection";
      layoutId: number;
      state: ConnectionState;
      observedAt: Date;
      detail?: string;
    }
  | {
      type: "block_occupancy";
      layoutId: number;
      blockId: number;
      observation: Observation<BlockOccupancy>;
    }
  | {
      type: "point_position";
      layoutId: number;
      pointId: number;
      observation: Observation<PointCondition>;
    }
  | {
      type: "signal_aspect";
      layoutId: number;
      signalId: number;
      observation: Observation<SignalAspect | "unknown" | "fault">;
    }
  | {
      type: "detection_section";
      layoutId: number;
      detectionSectionId: string;
      observation: Observation<BlockOccupancy | "unmonitored">;
    }
  | {
      type: "turnout_position";
      layoutId: number;
      turnoutId: string;
      observation: Observation<PointCondition>;
    }
  | {
      type: "signal_output";
      layoutId: number;
      signalId: string;
      observation: Observation<SignalAspect | "unknown" | "fault">;
    }
  | {
      type: "fault";
      layoutId: number;
      code: string;
      message: string;
      observedAt: Date;
    };

export interface HardwareCapabilities {
  layoutModes: readonly LayoutMode[];
  locomotiveControl: boolean;
  emergencyStop: boolean;
  pointControl: boolean;
  signalControl: boolean;
  occupancyFeedback: boolean;
  pointFeedback: boolean;
}

export interface HardwareDriver {
  readonly id: string;
  readonly capabilities: HardwareCapabilities;
  connectionState(layoutId: number): Promise<ConnectionState>;
  execute(command: HardwareCommand): Promise<CommandAcknowledgement>;
  subscribe(listener: (feedback: HardwareFeedback) => void): () => void;
}
