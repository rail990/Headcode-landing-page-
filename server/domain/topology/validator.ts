import type {
  PhysicalLayoutTopology,
  TopologyId,
} from "../../../shared/domain/layoutTopology";

export interface TopologyIssue {
  code: string;
  message: string;
  entityId?: TopologyId;
}

export interface TopologyValidationResult {
  valid: boolean;
  issues: TopologyIssue[];
}

function duplicates(values: string[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const value of values)
    seen.has(value) ? repeated.add(value) : seen.add(value);
  return [...repeated];
}

export function validateTopology(
  topology: PhysicalLayoutTopology
): TopologyValidationResult {
  const issues: TopologyIssue[] = [];
  const allIds = [
    ...topology.nodes,
    ...topology.ports,
    ...topology.segments,
    ...topology.turnouts,
    ...topology.crossings,
    ...topology.detectionSections,
    ...topology.signallingSections,
    ...topology.powerDistricts,
    ...topology.protectionZones,
    ...topology.signals,
  ].map(entity => entity.id);
  for (const id of duplicates(allIds))
    issues.push({
      code: "duplicate_id",
      entityId: id,
      message: `ID ${id} is used more than once`,
    });

  const nodes = new Map(topology.nodes.map(node => [node.id, node]));
  const ports = new Map(topology.ports.map(port => [port.id, port]));
  const segments = new Map(
    topology.segments.map(segment => [segment.id, segment])
  );

  for (const port of topology.ports) {
    const node = nodes.get(port.nodeId);
    if (!node)
      issues.push({
        code: "missing_node",
        entityId: port.id,
        message: `Port ${port.id} refers to a missing node`,
      });
    else if (!node.portIds.includes(port.id))
      issues.push({
        code: "node_port_mismatch",
        entityId: port.id,
        message: `Node ${node.id} does not list port ${port.id}`,
      });
  }
  for (const node of topology.nodes) {
    if (node.portIds.length === 0)
      issues.push({
        code: "node_without_ports",
        entityId: node.id,
        message: `Node ${node.id} has no ports`,
      });
    for (const portId of node.portIds)
      if (ports.get(portId)?.nodeId !== node.id)
        issues.push({
          code: "port_node_mismatch",
          entityId: node.id,
          message: `Port ${portId} is not owned by node ${node.id}`,
        });
  }
  const portUse = new Map<string, number>();
  for (const segment of topology.segments) {
    if (segment.portA === segment.portB)
      issues.push({
        code: "segment_loop",
        entityId: segment.id,
        message: `Segment ${segment.id} connects a port to itself`,
      });
    for (const portId of [segment.portA, segment.portB]) {
      if (!ports.has(portId))
        issues.push({
          code: "missing_port",
          entityId: segment.id,
          message: `Segment ${segment.id} refers to missing port ${portId}`,
        });
      portUse.set(portId, (portUse.get(portId) ?? 0) + 1);
    }
  }
  for (const [portId, count] of portUse)
    if (count > 1)
      issues.push({
        code: "ambiguous_port",
        entityId: portId,
        message: `Port ${portId} has ${count} external track connections`,
      });

  for (const turnout of topology.turnouts) {
    const node = nodes.get(turnout.nodeId);
    const required = [
      turnout.commonPortId,
      turnout.normalPortId,
      turnout.reversePortId,
    ];
    if (
      !node ||
      node.kind !== "turnout" ||
      required.some(id => !node.portIds.includes(id)) ||
      new Set(required).size !== 3
    ) {
      issues.push({
        code: "invalid_turnout",
        entityId: turnout.id,
        message: `Turnout ${turnout.id} must define three distinct ports on a turnout node`,
      });
    }
  }
  for (const crossing of topology.crossings) {
    const node = nodes.get(crossing.nodeId);
    if (!node || node.kind !== "crossing")
      issues.push({
        code: "invalid_crossing",
        entityId: crossing.id,
        message: `Crossing ${crossing.id} is not attached to a crossing node`,
      });
    for (const path of crossing.paths)
      if (
        !node?.portIds.includes(path.fromPortId) ||
        !node.portIds.includes(path.toPortId)
      )
        issues.push({
          code: "invalid_crossing_path",
          entityId: path.id,
          message: `Crossing path ${path.id} uses a port outside its node`,
        });
  }

  const validateCoverage = (
    kind: string,
    entities: Array<{ id: string; segmentIds: string[] }>
  ) => {
    for (const entity of entities) {
      if (entity.segmentIds.length === 0)
        issues.push({
          code: `empty_${kind}`,
          entityId: entity.id,
          message: `${kind} ${entity.id} covers no track`,
        });
      for (const segmentId of entity.segmentIds)
        if (!segments.has(segmentId))
          issues.push({
            code: "missing_segment",
            entityId: entity.id,
            message: `${kind} ${entity.id} refers to missing segment ${segmentId}`,
          });
    }
  };
  validateCoverage("detection_section", topology.detectionSections);
  validateCoverage("signalling_section", topology.signallingSections);
  validateCoverage("power_district", topology.powerDistricts);
  validateCoverage("protection_zone", topology.protectionZones);

  for (const signal of topology.signals) {
    if (
      !ports.has(signal.atPortId) ||
      !ports.has(signal.protectsTowardPortId) ||
      signal.atPortId === signal.protectsTowardPortId
    )
      issues.push({
        code: "invalid_signal_anchor",
        entityId: signal.id,
        message: `Signal ${signal.id} has an invalid directed anchor`,
      });
  }
  if (
    topology.mode !== "hybrid" &&
    topology.powerDistricts.some(
      d => d.tractionMode !== topology.mode && d.tractionMode !== "isolated"
    )
  )
    issues.push({
      code: "mode_mismatch",
      message: `Power districts are incompatible with ${topology.mode.toUpperCase()} layout mode`,
    });

  const connectedPorts = new Set(
    topology.segments.flatMap(segment => [segment.portA, segment.portB])
  );
  for (const node of topology.nodes)
    if (!node.portIds.some(id => connectedPorts.has(id)))
      issues.push({
        code: "disconnected_node",
        entityId: node.id,
        message: `Node ${node.id} is disconnected`,
      });
  return { valid: issues.length === 0, issues };
}
