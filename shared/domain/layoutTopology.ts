import type { LayoutMode } from "../control/state";
import type { PointPosition } from "../control/hardware";

export type TopologyId = string;
export type TractionMode = LayoutMode | "switchable" | "isolated";

export interface VisualMetadata {
  x: number;
  y: number;
  label?: string;
  rotation?: number;
}

export interface TrackPort {
  id: TopologyId;
  nodeId: TopologyId;
  label?: string;
}

export type NodeKind =
  | "plain"
  | "turnout"
  | "crossing"
  | "buffer_stop"
  | "boundary";

export interface TrackNode {
  id: TopologyId;
  kind: NodeKind;
  portIds: TopologyId[];
  visual?: VisualMetadata;
}

export interface TrackSegment {
  id: TopologyId;
  portA: TopologyId;
  portB: TopologyId;
  bidirectional: boolean;
  lengthMm?: number;
  visual?: { controlPoints?: Array<{ x: number; y: number }> };
}

export interface TurnoutDefinition {
  id: TopologyId;
  nodeId: TopologyId;
  commonPortId: TopologyId;
  normalPortId: TopologyId;
  reversePortId: TopologyId;
  policy: TurnoutAcceptancePolicy;
}

export type TurnoutAcceptancePolicy =
  | { mode: "proved"; commandTimeoutMs: number }
  | { mode: "assumed"; settlingTimeMs: number; commandTimeoutMs: number }
  | { mode: "manual"; confirmationTimeoutMs?: number };

export interface CrossingDefinition {
  id: TopologyId;
  nodeId: TopologyId;
  paths: Array<{
    id: TopologyId;
    fromPortId: TopologyId;
    toPortId: TopologyId;
    conflictGroup: string;
  }>;
}

export interface DetectionSection {
  id: TopologyId;
  name: string;
  segmentIds: TopologyId[];
  monitoring: "detected" | "unmonitored";
}

export interface SignallingSection {
  id: TopologyId;
  name: string;
  segmentIds: TopologyId[];
}

export interface PowerDistrict {
  id: TopologyId;
  name: string;
  segmentIds: TopologyId[];
  tractionMode: TractionMode;
}

export interface ProtectionZone {
  id: TopologyId;
  name: string;
  segmentIds: TopologyId[];
  kind: "overlap" | "protection";
}

export interface SignalAnchor {
  id: TopologyId;
  name: string;
  atPortId: TopologyId;
  protectsTowardPortId: TopologyId;
  presentation: "two_aspect" | "three_aspect";
  visual?: VisualMetadata;
}

export interface PhysicalLayoutTopology {
  layoutId: number;
  revision: number;
  name: string;
  mode: LayoutMode;
  nodes: TrackNode[];
  ports: TrackPort[];
  segments: TrackSegment[];
  turnouts: TurnoutDefinition[];
  crossings: CrossingDefinition[];
  detectionSections: DetectionSection[];
  signallingSections: SignallingSection[];
  powerDistricts: PowerDistrict[];
  protectionZones: ProtectionZone[];
  signals: SignalAnchor[];
}

export interface TraversalStep {
  segmentId: TopologyId;
  fromPortId: TopologyId;
  toPortId: TopologyId;
  turnoutRequirement?: { turnoutId: TopologyId; position: PointPosition };
  crossingPathId?: TopologyId;
  crossingConflictGroup?: string;
}
