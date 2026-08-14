import type {
  Direction,
  PointPosition,
  HardwareFeedback,
  CommandAcknowledgement,
} from "../../../../shared/control/hardware";
import type {
  CapabilityAdapter,
  PortCommandContext,
} from "../../../../shared/control/ports";
import type {
  ConnectionState,
  SignalAspect,
} from "../../../../shared/control/state";

export class SimulationClock {
  private instant: Date;
  private queue: Array<{ at: number; action: () => void }> = [];
  constructor(start = new Date("2026-01-01T00:00:00.000Z")) {
    this.instant = new Date(start);
  }
  now(): Date {
    return new Date(this.instant);
  }
  schedule(delayMs: number, action: () => void): void {
    this.queue.push({ at: this.instant.getTime() + delayMs, action });
    this.queue.sort((a, b) => a.at - b.at);
  }
  advance(ms: number): void {
    const target = this.instant.getTime() + ms;
    while (this.queue[0]?.at <= target) {
      const item = this.queue.shift()!;
      this.instant = new Date(item.at);
      item.action();
    }
    this.instant = new Date(target);
  }
}

export interface SimulatedTrain {
  id: string;
  locomotiveId: number;
  detectionPath: string[];
  pathIndex: number;
  speed: number;
  direction: Direction;
}

export class SimulationDriver implements CapabilityAdapter {
  readonly id = "simulation";
  readonly traction = this;
  readonly emergencyStop = {
    emergencyStop: (context: PortCommandContext, reason: string) =>
      this.stopAll(context, reason),
  };
  readonly turnouts = this;
  readonly signals = this;
  readonly occupancyFeedback = this;
  readonly turnoutFeedback = this;
  readonly signalFeedback = this;
  readonly connectionHealth = this;
  private listeners = new Set<(feedback: HardwareFeedback) => void>();
  private connectionListeners = new Set<
    (layoutId: number, state: ConnectionState) => void
  >();
  private state: ConnectionState = "connected";
  private trains = new Map<number, SimulatedTrain>();
  private failures = new Set<string>();
  constructor(
    readonly layoutId: number,
    readonly clock = new SimulationClock()
  ) {}

  addTrain(train: SimulatedTrain): void {
    this.trains.set(train.locomotiveId, { ...train });
    this.emitOccupancy(train.detectionPath[train.pathIndex], "occupied");
  }
  injectFailure(
    capability: "traction" | "turnout" | "signal",
    id: string
  ): void {
    this.failures.add(`${capability}:${id}`);
  }
  clearFailures(): void {
    this.failures.clear();
  }
  disconnect(): void {
    this.state = "disconnected";
    for (const listener of this.connectionListeners)
      listener(this.layoutId, this.state);
    this.emit({
      type: "connection",
      layoutId: this.layoutId,
      state: this.state,
      observedAt: this.clock.now(),
    });
  }
  reconnect(): void {
    this.state = "connected";
    for (const listener of this.connectionListeners)
      listener(this.layoutId, this.state);
    this.emit({
      type: "connection",
      layoutId: this.layoutId,
      state: this.state,
      observedAt: this.clock.now(),
    });
  }
  connectionState(): Promise<ConnectionState> {
    return Promise.resolve(this.state);
  }
  subscribeConnection(
    listener: (layoutId: number, state: ConnectionState) => void
  ): () => void {
    this.connectionListeners.add(listener);
    return () => this.connectionListeners.delete(listener);
  }
  subscribe(listener: (feedback: HardwareFeedback) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async setLocomotiveSpeed(
    context: PortCommandContext,
    locomotiveId: number,
    speed: number,
    direction: Direction = "forward"
  ): Promise<CommandAcknowledgement> {
    const failure = this.commandGuard(context, `traction:${locomotiveId}`);
    if (failure) return failure;
    const train = this.trains.get(locomotiveId);
    if (!train)
      return this.ack(
        context,
        "rejected",
        `Unknown simulated locomotive ${locomotiveId}`
      );
    train.speed = speed;
    train.direction = direction;
    if (speed > 0) this.clock.schedule(1000, () => this.moveTrain(train));
    return this.ack(context, "acknowledged");
  }
  async stopAll(
    context: PortCommandContext,
    reason: string
  ): Promise<CommandAcknowledgement> {
    for (const train of this.trains.values()) train.speed = 0;
    this.emit({
      type: "fault",
      layoutId: this.layoutId,
      code: "emergency_stop",
      message: reason,
      observedAt: this.clock.now(),
    });
    return this.ack(context, "acknowledged", "All simulated traction stopped");
  }
  async setTurnout(
    context: PortCommandContext,
    turnoutId: string,
    position: PointPosition
  ): Promise<CommandAcknowledgement> {
    const failure = this.commandGuard(context, `turnout:${turnoutId}`);
    if (failure) return failure;
    this.emit({
      type: "turnout_position",
      layoutId: this.layoutId,
      turnoutId,
      observation: {
        value: "moving",
        quality: "current",
        observedAt: this.clock.now(),
      },
    });
    this.clock.schedule(250, () =>
      this.emit({
        type: "turnout_position",
        layoutId: this.layoutId,
        turnoutId,
        observation: {
          value: position,
          quality: "current",
          observedAt: this.clock.now(),
        },
      })
    );
    return this.ack(context, "acknowledged");
  }
  async setSignalAspect(
    context: PortCommandContext,
    signalId: string,
    aspect: SignalAspect
  ): Promise<CommandAcknowledgement> {
    const failure = this.commandGuard(context, `signal:${signalId}`);
    if (failure) return failure;
    this.clock.schedule(50, () =>
      this.emit({
        type: "signal_output",
        layoutId: this.layoutId,
        signalId,
        observation: {
          value: aspect,
          quality: "current",
          observedAt: this.clock.now(),
        },
      })
    );
    return this.ack(context, "acknowledged");
  }
  emitContradictoryTurnout(turnoutId: string, position: PointPosition): void {
    this.emit({
      type: "turnout_position",
      layoutId: this.layoutId,
      turnoutId,
      observation: {
        value: position,
        quality: "fault",
        observedAt: this.clock.now(),
        detail: "Injected contradictory feedback",
      },
    });
  }
  emitStaleDetection(detectionSectionId: string): void {
    this.emit({
      type: "detection_section",
      layoutId: this.layoutId,
      detectionSectionId,
      observation: {
        value: "stale",
        quality: "stale",
        observedAt: this.clock.now(),
      },
    });
  }

  private moveTrain(train: SimulatedTrain): void {
    if (train.speed <= 0) return;
    const previous = train.detectionPath[train.pathIndex];
    const nextIndex =
      train.direction === "forward" ? train.pathIndex + 1 : train.pathIndex - 1;
    if (nextIndex < 0 || nextIndex >= train.detectionPath.length) {
      train.speed = 0;
      return;
    }
    train.pathIndex = nextIndex;
    this.emitOccupancy(previous, "clear");
    this.emitOccupancy(train.detectionPath[nextIndex], "occupied");
    this.clock.schedule(1000, () => this.moveTrain(train));
  }
  private emitOccupancy(id: string, value: "clear" | "occupied"): void {
    this.emit({
      type: "detection_section",
      layoutId: this.layoutId,
      detectionSectionId: id,
      observation: { value, quality: "current", observedAt: this.clock.now() },
    });
  }
  private emit(feedback: HardwareFeedback): void {
    for (const listener of this.listeners) listener(feedback);
  }
  private commandGuard(
    context: PortCommandContext,
    key: string
  ): CommandAcknowledgement | undefined {
    if (this.state !== "connected")
      return this.ack(context, "failed", "Simulation adapter is disconnected");
    if (this.failures.has(key))
      return this.ack(context, "failed", `Injected command failure for ${key}`);
    return undefined;
  }
  private ack(
    context: PortCommandContext,
    status: CommandAcknowledgement["status"],
    detail?: string
  ): CommandAcknowledgement {
    return {
      commandId: context.commandId,
      status,
      acknowledgedAt: this.clock.now(),
      detail,
    };
  }
}
