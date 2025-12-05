#!/usr/bin/env tsx
/**
 * Verify dependencies - check for circular dependencies, orphaned references, and bidirectional consistency
 */

import { CombinedData, VerificationResult, Feature } from '../tools/types';

export function verifyDependencies(data: CombinedData): VerificationResult {
  const { manifest, features } = data;
  const allFeatureIds = new Set(manifest.features.map(f => f.feature_id));
  const errors: VerificationResult['errors'] = [];
  const warnings: VerificationResult['warnings'] = [];

  // Build feature map for quick lookup
  const featureMap = new Map<string, Feature>();
  features.forEach(f => featureMap.set(f.feature_id, f));

  // Check for circular dependencies
  function checkCircular(
    featureId: string,
    visited: Set<string>,
    path: string[]
  ): void {
    const feature = featureMap.get(featureId);
    if (!feature) return;

    const deps = feature.metadata.downstream_dependencies || [];
    const circular = deps.filter(dep => visited.has(dep));

    if (circular.length > 0) {
      errors.push({
        type: 'circular_dependency',
        feature_id: featureId,
        path: [...path, featureId].join(' -> '),
        circular_refs: circular,
        message: `Circular dependency detected: ${[...path, featureId, ...circular].join(' -> ')}`
      });
    }

    // Continue checking dependencies
    deps.forEach(dep => {
      if (!visited.has(dep)) {
        const newVisited = new Set(visited);
        newVisited.add(featureId);
        checkCircular(dep, newVisited, [...path, featureId]);
      }
    });
  }

  // Check for orphaned feature references
  const allDeps = new Set<string>();
  const allUpstream = new Set<string>();

  features.forEach(feature => {
    (feature.metadata.downstream_dependencies || []).forEach(dep => allDeps.add(dep));
    (feature.metadata.upstream_dependencies || []).forEach(up => allUpstream.add(up));
  });

  const allRefs = new Set([...allDeps, ...allUpstream]);
  const orphaned = Array.from(allRefs).filter(ref => !allFeatureIds.has(ref));

  orphaned.forEach(ref => {
    errors.push({
      type: 'orphaned_reference',
      feature_id: ref,
      message: `Referenced feature does not exist in manifest: ${ref}`
    });
  });

  // Check bidirectional consistency
  features.forEach(feature => {
    const featureId = feature.feature_id;
    const downstream = feature.metadata.downstream_dependencies || [];

    downstream.forEach(depId => {
      const depFeature = featureMap.get(depId);
      if (depFeature) {
        const upstream = depFeature.metadata.upstream_dependencies || [];
        if (!upstream.includes(featureId)) {
          warnings.push({
            type: 'missing_bidirectional_link',
            feature_id: featureId,
            dependency: depId,
            message: `Feature depends on ${depId} but reverse link missing`
          });
        }
      }
    });
  });

  // Run circular dependency check for all features
  features.forEach(feature => {
    checkCircular(feature.feature_id, new Set(), []);
  });

  return {
    status: errors.length === 0 ? 'pass' : 'fail',
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

