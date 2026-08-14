import type {
  PhysicalLayoutTopology,
  TopologyId,
  TraversalStep,
} from "../../../shared/domain/layoutTopology";
import type { PointPosition } from "../../../shared/control/hardware";
import { findPaths } from "../topology/traversal";
import { validateTopology } from "../topology/validator";

export interface CompiledRoute {
  id: TopologyId;
  topologyRevision: number;
  entryPortId: TopologyId;
  destinationPortId: TopologyId;
  path: TraversalStep[];
  segmentIds: TopologyId[];
  requiredTurnouts: Array<{ turnoutId: TopologyId; position: PointPosition }>;
  detectionSectionIds: TopologyId[];
  signallingSectionIds: TopologyId[];
  protectionZoneIds: TopologyId[];
  powerDistrictIds: TopologyId[];
  crossingConflictGroups: string[];
  releaseSequence: TopologyId[];
  conflictRouteIds: TopologyId[];
}

function intersects(a: string[], b: string[]): boolean {
  const values = new Set(a);
  return b.some(value => values.has(value));
}

export function compileRoute(
  topology: PhysicalLayoutTopology,
  id: string,
  entryPortId: string,
  destinationPortId: string
): CompiledRoute {
  const validation = validateTopology(topology);
  if (!validation.valid)
    throw new Error(
      `Cannot compile a route from invalid topology: ${validation.issues.map(issue => issue.message).join("; ")}`
    );
  const path = findPaths(topology, entryPortId, destinationPortId, 1)[0];
  if (!path)
    throw new Error(
      `No traversable path exists from ${entryPortId} to ${destinationPortId}`
    );
  const segmentIds = path
    .map(step => step.segmentId)
    .filter(id => !id.startsWith("@node:"));
  const turnoutPositions = new Map<string, PointPosition>();
  for (const requirement of path.flatMap(step =>
    step.turnoutRequirement ? [step.turnoutRequirement] : []
  )) {
    const previous = turnoutPositions.get(requirement.turnoutId);
    if (previous && previous !== requirement.position)
      throw new Error(
        `Route requires incompatible positions for turnout ${requirement.turnoutId}`
      );
    turnoutPositions.set(requirement.turnoutId, requirement.position);
  }
  const covering = (items: Array<{ id: string; segmentIds: string[] }>) =>
    items
      .filter(item => intersects(item.segmentIds, segmentIds))
      .map(item => item.id);
  const detectionSectionIds = covering(topology.detectionSections);
  return {
    id,
    topologyRevision: topology.revision,
    entryPortId,
    destinationPortId,
    path,
    segmentIds,
    requiredTurnouts: [...turnoutPositions].map(([turnoutId, position]) => ({
      turnoutId,
      position,
    })),
    detectionSectionIds,
    signallingSectionIds: covering(topology.signallingSections),
    protectionZoneIds: covering(topology.protectionZones),
    powerDistrictIds: covering(topology.powerDistricts),
    crossingConflictGroups: [
      ...new Set(
        path.flatMap(step =>
          step.crossingConflictGroup ? [step.crossingConflictGroup] : []
        )
      ),
    ],
    releaseSequence: detectionSectionIds,
    conflictRouteIds: [],
  };
}

export function deriveRouteConflicts(routes: CompiledRoute[]): CompiledRoute[] {
  const conflicts = new Map(routes.map(route => [route.id, new Set<string>()]));
  for (let leftIndex = 0; leftIndex < routes.length; leftIndex += 1) {
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < routes.length;
      rightIndex += 1
    ) {
      const left = routes[leftIndex];
      const right = routes[rightIndex];
      const incompatibleTurnout = left.requiredTurnouts.some(l =>
        right.requiredTurnouts.some(
          r => r.turnoutId === l.turnoutId && r.position !== l.position
        )
      );
      const crossingConflict = intersects(
        left.crossingConflictGroups,
        right.crossingConflictGroups
      );
      const protectedOverlap = intersects(
        [...left.segmentIds, ...left.protectionZoneIds],
        [...right.segmentIds, ...right.protectionZoneIds]
      );
      const opposingMovement = left.path.some(l =>
        right.path.some(
          r =>
            l.segmentId === r.segmentId &&
            l.fromPortId === r.toPortId &&
            l.toPortId === r.fromPortId
        )
      );
      if (
        incompatibleTurnout ||
        crossingConflict ||
        protectedOverlap ||
        opposingMovement
      ) {
        conflicts.get(left.id)?.add(right.id);
        conflicts.get(right.id)?.add(left.id);
      }
    }
  }
  return routes.map(route => ({
    ...route,
    conflictRouteIds: [...(conflicts.get(route.id) ?? [])].sort(),
  }));
}

export function generateRoutes(
  topology: PhysicalLayoutTopology
): CompiledRoute[] {
  const boundaryPorts = topology.nodes
    .filter(node => node.kind === "boundary" || node.kind === "buffer_stop")
    .flatMap(node => node.portIds);
  const routes: CompiledRoute[] = [];
  for (const entry of topology.signals.map(signal => signal.atPortId)) {
    for (const destination of boundaryPorts) {
      if (entry === destination) continue;
      try {
        routes.push(
          compileRoute(
            topology,
            `route:${entry}:${destination}`,
            entry,
            destination
          )
        );
      } catch {
        /* not every boundary pair is connected */
      }
    }
  }
  return deriveRouteConflicts(routes);
}
