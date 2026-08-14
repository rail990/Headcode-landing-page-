export interface ControlAuditEvent {
  id: string;
  layoutId: number;
  occurredAt: Date;
  type:
    | "command"
    | "acknowledgement"
    | "feedback"
    | "route_transition"
    | "protection"
    | "fault"
    | "emergency_stop"
    | "resynchronization";
  resourceId?: string;
  detail: string;
}

export class InMemoryControlEventLog {
  private readonly events: ControlAuditEvent[] = [];
  append(event: ControlAuditEvent): void {
    this.events.push({ ...event });
  }
  forLayout(layoutId: number): ControlAuditEvent[] {
    return this.events
      .filter(event => event.layoutId === layoutId)
      .map(event => ({ ...event }));
  }
}
