#!/usr/bin/env tsx
/**
 * Find orphaned feature references
 */

import { CombinedData, Feature } from '../tools/types';

export function findOrphanedFeatures(data: CombinedData): {
  orphaned_references: string[];
  isolated_features: string[];
  total_orphaned_refs: number;
  total_isolated: number;
} {
  const { manifest, features } = data;
  const allFeatureIds = new Set(manifest.features.map(f => f.feature_id));

  // Get all referenced feature IDs
  const allDeps = new Set<string>();
  const allUpstream = new Set<string>();

  features.forEach(feature => {
    (feature.metadata.downstream_dependencies || []).forEach(dep => allDeps.add(dep));
    (feature.metadata.upstream_dependencies || []).forEach(up => allUpstream.add(up));
  });

  const allRefs = new Set([...allDeps, ...allUpstream]);

  // Find references that don't exist
  const orphaned = Array.from(allRefs).filter(ref => !allFeatureIds.has(ref));

  // Find features that nothing depends on and don't depend on anything
  const isolated = features.filter(feature => {
    const hasDownstream = (feature.metadata.downstream_dependencies || []).length > 0;
    const hasUpstream = (feature.metadata.upstream_dependencies || []).length > 0;
    return !hasDownstream && !hasUpstream;
  });

  return {
    orphaned_references: orphaned,
    isolated_features: isolated.map(f => f.feature_id),
    total_orphaned_refs: orphaned.length,
    total_isolated: isolated.length
  };
}

