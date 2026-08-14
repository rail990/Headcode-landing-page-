import { randomUUID } from "node:crypto";
import type { Direction } from "../../shared/control/hardware";
import type { PortCommandContext } from "../../shared/control/ports";
import { assessMovement } from "../domain/protection/movementProtection";
import { deriveSignalDecision } from "../domain/signalling/aspectEngine";
import { InterlockingEngine } from "../domain/interlocking/routeMachine";
import { DriverRegistry } from "../hardware/driverRegistry";
import { InMemoryControlEventLog } from "../runtime/eventLog";
import { LiveStateStore } from "../runtime/liveStateStore";

export class ControlCoordinator {
  constructor(
    private readonly layoutId: number,
    private readonly interlocking: InterlockingEngine,
    private readonly live: LiveStateStore,
    private readonly drivers: DriverRegistry,
    private readonly audit: InMemoryControlEventLog,
    private readonly now: () => Date = () => new Date()
  ) {}

  async setLocomotiveSpeed(
    adapterId: string,
    routeId: string,
    locomotiveId: number,
    speed: number,
    direction?: Direction
  ) {
    this.drivers.assertTractionPermitted(this.layoutId, speed);
    const signal = deriveSignalDecision(
      this.interlocking.route(routeId),
      this.live
    );
    const protection = assessMovement(
      { layoutId: this.layoutId, targetId: String(locomotiveId), speed },
      signal,
      false
    );
    if (!protection.permitted) {
      this.audit.append({
        id: randomUUID(),
        layoutId: this.layoutId,
        occurredAt: this.now(),
        type: "protection",
        resourceId: String(locomotiveId),
        detail: protection.reason,
      });
      throw new Error(protection.reason);
    }
    const traction = this.drivers.get(adapterId).traction;
    if (!traction)
      throw new Error(`Adapter ${adapterId} has no traction capability`);
    const acknowledgement = await traction.setLocomotiveSpeed(
      this.context(),
      locomotiveId,
      speed,
      direction
    );
    this.audit.append({
      id: randomUUID(),
      layoutId: this.layoutId,
      occurredAt: this.now(),
      type: "acknowledgement",
      resourceId: String(locomotiveId),
      detail: `${acknowledgement.status}: ${acknowledgement.detail ?? "traction command"}`,
    });
    return acknowledgement;
  }

  async emergencyStop(reason: string): Promise<void> {
    this.drivers.latchEmergencyStop(this.layoutId);
    const context = this.context();
    await Promise.all(
      this.drivers
        .all()
        .flatMap(adapter =>
          adapter.emergencyStop
            ? [adapter.emergencyStop.emergencyStop(context, reason)]
            : []
        )
    );
    this.audit.append({
      id: randomUUID(),
      layoutId: this.layoutId,
      occurredAt: this.now(),
      type: "emergency_stop",
      detail: reason,
    });
  }

  private context(): PortCommandContext {
    return {
      commandId: randomUUID(),
      layoutId: this.layoutId,
      issuedAt: this.now(),
      timeoutMs: 1000,
    };
  }
}
