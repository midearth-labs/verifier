#!/usr/bin/env tsx
/**
 * Verify dependencies - check for circular dependencies, orphaned references, and bidirectional consistency
 */

import { CombinedData, VerificationResult, Feature } from '../tools/types';

export function verifyDependencies(data: CombinedData): VerificationResult {
  const { manifest, features } = data;
  const allFeatureIds = new Set(manifest.features.map(f => f.feature_id));
  const errors: NonNullable<VerificationResult['errors']> = [];
  const warnings: NonNullable<VerificationResult['warnings']> = [];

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

  // Check for orphaned feature references (feature-level dependencies)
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

  // Check for orphaned feature references in requirement dependencies
  features.forEach(feature => {
    const requirements = feature.metadata.requirements || [];
    requirements.forEach(req => {
      const reqDeps = req.dependencies || [];
      reqDeps.forEach(depId => {
        if (!allFeatureIds.has(depId)) {
          errors.push({
            type: 'orphaned_requirement_dependency',
            feature_id: feature.feature_id,
            requirement_id: req.id,
            dependency: depId,
            message: `Requirement ${req.id} in feature ${feature.feature_id} references non-existent feature: ${depId}`
          });
        }
      });
    });
  });

  // Check bidirectional consistency (feature-level)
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
            message: `Feature ${featureId} depends on ${depId} but reverse link missing in feature file`
          });
        }
      }
    });
  });

  // Check bidirectional consistency (manifest-level)
  // Build manifest feature map for quick lookup
  const manifestFeatureMap = new Map<string, typeof manifest.features[0]>();
  manifest.features.forEach(f => manifestFeatureMap.set(f.feature_id, f));

  manifest.features.forEach(manifestFeature => {
    const featureId = manifestFeature.feature_id;
    const downstream = manifestFeature.downstream_dependencies || [];
    const upstream = manifestFeature.upstream_dependencies || [];

    // Check: If X has Y in downstream_dependencies, Y should have X in upstream_dependencies
    downstream.forEach(depId => {
      const depManifestFeature = manifestFeatureMap.get(depId);
      if (depManifestFeature) {
        const depUpstream = depManifestFeature.upstream_dependencies || [];
        if (!depUpstream.includes(featureId)) {
          errors.push({
            type: 'manifest_bidirectional_inconsistency',
            feature_id: featureId,
            dependency: depId,
            message: `Manifest: Feature ${featureId} declares ${depId} as downstream dependency, but ${depId} does not declare ${featureId} as upstream dependency`
          });
        }
      }
    });

    // Check: If X has Y in upstream_dependencies, Y should have X in downstream_dependencies
    upstream.forEach(upId => {
      const upManifestFeature = manifestFeatureMap.get(upId);
      if (upManifestFeature) {
        const upDownstream = upManifestFeature.downstream_dependencies || [];
        if (!upDownstream.includes(featureId)) {
          errors.push({
            type: 'manifest_bidirectional_inconsistency',
            feature_id: featureId,
            dependency: upId,
            message: `Manifest: Feature ${featureId} declares ${upId} as upstream dependency, but ${upId} does not declare ${featureId} as downstream dependency`
          });
        }
      }
    });
  });

  // Run circular dependency check for all features
  features.forEach(feature => {
    checkCircular(feature.feature_id, new Set(), []);
  });

  // Check for circular dependencies through requirement dependencies
  // Build requirement dependency graph: feature -> set of features it depends on via requirements
  const reqDepGraph = new Map<string, Set<string>>();
  features.forEach(feature => {
    const reqDeps = new Set<string>();
    const requirements = feature.metadata.requirements || [];
    requirements.forEach(req => {
      (req.dependencies || []).forEach(depId => {
        if (allFeatureIds.has(depId)) {
          reqDeps.add(depId);
        }
      });
    });
    if (reqDeps.size > 0) {
      reqDepGraph.set(feature.feature_id, reqDeps);
    }
  });

  // Check for cycles in requirement dependency graph
  function checkRequirementCircular(
    featureId: string,
    visited: Set<string>,
    path: string[]
  ): void {
    const reqDeps = reqDepGraph.get(featureId);
    if (!reqDeps) return;

    const circular = Array.from(reqDeps).filter(dep => visited.has(dep));

    if (circular.length > 0) {
      errors.push({
        type: 'circular_requirement_dependency',
        feature_id: featureId,
        path: [...path, featureId].join(' -> '),
        circular_refs: circular,
        message: `Circular requirement dependency detected: ${[...path, featureId, ...circular].join(' -> ')}`
      });
    }

    // Continue checking dependencies
    reqDeps.forEach(dep => {
      if (!visited.has(dep)) {
        const newVisited = new Set(visited);
        newVisited.add(featureId);
        checkRequirementCircular(dep, newVisited, [...path, featureId]);
      }
    });
  }

  // Run circular requirement dependency check for all features with requirement dependencies
  reqDepGraph.forEach((_, featureId) => {
    checkRequirementCircular(featureId, new Set(), []);
  });

  return {
    status: errors.length === 0 ? 'pass' : 'fail',
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

