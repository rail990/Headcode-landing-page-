import type { ConnectionState } from "../../shared/control/state";
import { LiveStateStore } from "./liveStateStore";

export type ResynchronizationState =
  | "restricted"
  | "connecting"
  | "collecting_snapshot"
  | "reconciling"
  | "awaiting_acknowledgement"
  | "ready"
  | "fault";

export class ResynchronizationCoordinator {
  state: ResynchronizationState = "restricted";
  private snapshotAccepted = false;
  constructor(private readonly live: LiveStateStore) {}
  connectionChanged(adapterId: string, connection: ConnectionState): void {
    this.live.setConnection(adapterId, connection);
    if (connection !== "connected") {
      this.live.enterRestrictedEpoch("disconnect");
      this.state = "restricted";
      this.snapshotAccepted = false;
    } else this.state = "collecting_snapshot";
  }
  snapshotCollected(consistent: boolean): void {
    this.state = consistent ? "awaiting_acknowledgement" : "fault";
    this.snapshotAccepted = consistent;
  }
  acknowledge(): void {
    if (this.state !== "awaiting_acknowledgement" || !this.snapshotAccepted)
      throw new Error(
        "A consistent snapshot is required before control can be enabled"
      );
    this.state = "ready";
  }
  restart(): void {
    this.live.enterRestrictedEpoch("restart");
    this.state = "restricted";
    this.snapshotAccepted = false;
  }
  mayClearSignals(): boolean {
    return this.state === "ready";
  }
}
