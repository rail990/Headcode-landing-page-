import { randomUUID } from "node:crypto";
import type { ApplicationControlCommand, ControlCommandContext, ControlCommandHandler, ControlCommandResult } from "../../shared/control/commands";
import type { HardwareCommand, HardwareDriver } from "../../shared/control/hardware";

export interface ControlStateRepository {
  assertLayoutOwned(userId: number, layoutId: number): Promise<void>;
  assertLocomotiveOwned(userId: number, locomotiveId: number): Promise<{ layoutId: number }>;
  setLocomotiveCommandedState(locomotiveId: number, speed: number, direction?: "forward" | "reverse"): Promise<void>;
  stopAllLocomotives(layoutId: number): Promise<void>;
}

export class ApplicationControlService implements ControlCommandHandler {
  constructor(private readonly repository: ControlStateRepository, private readonly driver?: HardwareDriver) {}

  async execute(command: ApplicationControlCommand, context: ControlCommandContext): Promise<ControlCommandResult> {
    await this.repository.assertLayoutOwned(context.userId, command.layoutId);
    const commandId = randomUUID();

    if (command.type === "set_locomotive_speed") {
      const locomotive = await this.repository.assertLocomotiveOwned(context.userId, command.locomotiveId);
      if (locomotive.layoutId !== command.layoutId) throw new Error("Locomotive does not belong to the command layout");
      await this.repository.setLocomotiveCommandedState(command.locomotiveId, command.speed, command.direction);
    } else if (command.type === "emergency_stop") {
      await this.repository.stopAllLocomotives(command.layoutId);
    } else {
      return { accepted: false, commandId, detail: "Command is reserved for the Phase 1B control core" };
    }

    if (!this.driver) {
      return { accepted: true, commandId, detail: "Commanded state recorded; no hardware driver is configured" };
    }

    const hardwareCommand: HardwareCommand = command.type === "emergency_stop"
      ? { type: "emergency_stop", commandId, layoutId: command.layoutId, issuedAt: context.requestedAt, timeoutMs: 1000, reason: command.reason }
      : { type: "set_locomotive_speed", commandId, layoutId: command.layoutId, issuedAt: context.requestedAt, timeoutMs: 1000, locomotiveId: command.locomotiveId, speed: command.speed, direction: command.direction };
    const acknowledgement = await this.driver.execute(hardwareCommand);
    return { accepted: acknowledgement.status === "accepted" || acknowledgement.status === "acknowledged", commandId, detail: acknowledgement.detail };
  }
}
