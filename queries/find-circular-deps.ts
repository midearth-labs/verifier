#!/usr/bin/env tsx
/**
 * Find circular dependencies in feature graph
 */

import { CombinedData, Feature } from '../tools/types';

export function findCircularDeps(data: CombinedData): Array<{
  type: string;
  feature_id: string;
  cycle_path: string;
  circular_refs: string[];
}> {
  const { features } = data;
  const featureMap = new Map<string, Feature>();
  features.forEach(f => featureMap.set(f.feature_id, f));

  const cycles: Array<{
    type: string;
    feature_id: string;
    cycle_path: string;
    circular_refs: string[];
  }> = [];

  function findCycle(
    startId: string,
    visited: Set<string>,
    path: string[]
  ): void {
    const feature = featureMap.get(startId);
    if (!feature) return;

    const deps = feature.metadata.downstream_dependencies || [];
    const circular = deps.filter(dep => visited.has(dep));

    if (circular.length > 0) {
      cycles.push({
        type: 'circular_dependency',
        feature_id: startId,
        cycle_path: [...path, startId].join(' -> '),
        circular_refs: circular
      });
    } else {
      // Continue searching
      deps.forEach(dep => {
        if (!visited.has(dep)) {
          const newVisited = new Set(visited);
          newVisited.add(startId);
          findCycle(dep, newVisited, [...path, startId]);
        }
      });
    }
  }

  features.forEach(feature => {
    findCycle(feature.feature_id, new Set(), []);
  });

  return cycles;
}

