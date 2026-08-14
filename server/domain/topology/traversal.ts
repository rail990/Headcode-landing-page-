import type {
  PhysicalLayoutTopology,
  TopologyId,
  TraversalStep,
} from "../../../shared/domain/layoutTopology";

interface Transition extends TraversalStep {}

export function topologyTransitions(
  topology: PhysicalLayoutTopology
): Map<TopologyId, Transition[]> {
  const result = new Map<TopologyId, Transition[]>();
  const add = (from: string, transition: Transition) =>
    result.set(from, [...(result.get(from) ?? []), transition]);
  const addPair = (
    segmentId: string,
    a: string,
    b: string,
    bidirectional: boolean
  ) => {
    add(a, { segmentId, fromPortId: a, toPortId: b });
    if (bidirectional) add(b, { segmentId, fromPortId: b, toPortId: a });
  };
  for (const segment of topology.segments)
    addPair(segment.id, segment.portA, segment.portB, segment.bidirectional);

  const internal = "@node:";
  for (const node of topology.nodes) {
    const turnout = topology.turnouts.find(item => item.nodeId === node.id);
    const crossing = topology.crossings.find(item => item.nodeId === node.id);
    if (turnout) {
      for (const [branch, position] of [
        [turnout.normalPortId, "normal"],
        [turnout.reversePortId, "reverse"],
      ] as const) {
        add(turnout.commonPortId, {
          segmentId: `${internal}${node.id}`,
          fromPortId: turnout.commonPortId,
          toPortId: branch,
          turnoutRequirement: { turnoutId: turnout.id, position },
        });
        add(branch, {
          segmentId: `${internal}${node.id}`,
          fromPortId: branch,
          toPortId: turnout.commonPortId,
          turnoutRequirement: { turnoutId: turnout.id, position },
        });
      }
    } else if (crossing) {
      for (const path of crossing.paths) {
        add(path.fromPortId, {
          segmentId: `${internal}${node.id}`,
          fromPortId: path.fromPortId,
          toPortId: path.toPortId,
          crossingPathId: path.id,
          crossingConflictGroup: path.conflictGroup,
        });
        add(path.toPortId, {
          segmentId: `${internal}${node.id}`,
          fromPortId: path.toPortId,
          toPortId: path.fromPortId,
          crossingPathId: path.id,
          crossingConflictGroup: path.conflictGroup,
        });
      }
    } else if (node.kind === "plain") {
      for (const from of node.portIds)
        for (const to of node.portIds)
          if (from !== to)
            add(from, {
              segmentId: `${internal}${node.id}`,
              fromPortId: from,
              toPortId: to,
            });
    }
  }
  return result;
}

export function findPaths(
  topology: PhysicalLayoutTopology,
  entryPortId: string,
  destinationPortId: string,
  maxPaths = 32
): TraversalStep[][] {
  const transitions = topologyTransitions(topology);
  const paths: TraversalStep[][] = [];
  const walk = (
    portId: string,
    path: TraversalStep[],
    visitedPorts: Set<string>
  ) => {
    if (paths.length >= maxPaths) return;
    if (portId === destinationPortId) {
      paths.push(path);
      return;
    }
    for (const step of transitions.get(portId) ?? []) {
      if (visitedPorts.has(step.toPortId)) continue;
      const nextVisited = new Set(visitedPorts);
      nextVisited.add(step.toPortId);
      walk(step.toPortId, [...path, step], nextVisited);
    }
  };
  walk(entryPortId, [], new Set([entryPortId]));
  return paths.sort((a, b) => a.length - b.length);
}
