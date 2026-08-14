import type { CapabilityAdapter } from "../../shared/control/ports";

export class DriverRegistry {
  private readonly adapters = new Map<string, CapabilityAdapter>();
  private emergencyLatched = new Set<number>();

  register(adapter: CapabilityAdapter): void {
    if (this.adapters.has(adapter.id))
      throw new Error(`Adapter ${adapter.id} is already registered`);
    this.adapters.set(adapter.id, adapter);
  }

  get(id: string): CapabilityAdapter {
    const adapter = this.adapters.get(id);
    if (!adapter) throw new Error(`Adapter ${id} is not registered`);
    return adapter;
  }

  all(): CapabilityAdapter[] {
    return [...this.adapters.values()];
  }
  latchEmergencyStop(layoutId: number): void {
    this.emergencyLatched.add(layoutId);
  }
  clearEmergencyStop(layoutId: number): void {
    this.emergencyLatched.delete(layoutId);
  }
  assertTractionPermitted(layoutId: number, speed: number): void {
    if (speed > 0 && this.emergencyLatched.has(layoutId))
      throw new Error(
        "Emergency stop is latched; non-zero traction is prohibited"
      );
  }
}
