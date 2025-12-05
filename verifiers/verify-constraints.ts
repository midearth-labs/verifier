#!/usr/bin/env tsx
/**
 * Verify constraints - validate constraint feasibility and propagation
 */

import { CombinedData, VerificationResult, Feature } from '../tools/types';

export function verifyConstraints(data: CombinedData): VerificationResult {
  const { features } = data;
  const errors: VerificationResult['errors'] = [];
  const warnings: VerificationResult['warnings'] = [];

  // Build feature map for quick lookup
  const featureMap = new Map<string, Feature>();
  features.forEach(f => featureMap.set(f.feature_id, f));

  // Check constraint propagation through dependency chains
  function checkConstraintPropagation(feature: Feature): void {
    const featureId = feature.feature_id;
    const constraints = feature.metadata.constraints;
    const deps = feature.metadata.downstream_dependencies || [];

    if (!constraints) return;

    const perf = constraints.performance;
    if (perf) {
      // Check latency constraints
      const maxLatency = perf.max_flow_duration_ms || perf.max_latency_ms;
      if (maxLatency) {
        const depFeatures = deps.map(id => featureMap.get(id)).filter((f): f is Feature => f !== undefined);
        const depLatencies = depFeatures
          .map(dep => {
            const depPerf = dep.metadata.constraints?.performance;
            return depPerf?.p95_latency_ms || depPerf?.max_latency_ms || 0;
          })
          .filter(l => l > 0);

        const totalDepLatency = depLatencies.reduce((sum, lat) => sum + lat, 0);

        if (totalDepLatency >= maxLatency) {
          errors.push({
            type: 'constraint_violation',
            feature_id: featureId,
            constraint_type: 'performance',
            message: `Total dependency latency (${totalDepLatency}ms) exceeds feature requirement (${maxLatency}ms)`,
            dependency_latencies: depFeatures.map(dep => ({
              feature_id: dep.feature_id,
              latency_ms: dep.metadata.constraints?.performance?.p95_latency_ms ||
                          dep.metadata.constraints?.performance?.max_latency_ms || 0
            }))
          });
        }
      }

      // Check uptime SLA constraints
      const uptimeSla = perf.uptime_sla;
      if (uptimeSla) {
        const depFeatures = deps.map(id => featureMap.get(id)).filter((f): f is Feature => f !== undefined);
        const depUptimes = depFeatures
          .map(dep => dep.metadata.constraints?.performance?.uptime_sla)
          .filter((u): u is number => u !== undefined);

        if (depUptimes.length > 0) {
          const minDepUptime = Math.min(...depUptimes);
          if (minDepUptime < uptimeSla) {
            errors.push({
              type: 'constraint_violation',
              feature_id: featureId,
              constraint_type: 'performance',
              message: `Feature requires uptime_sla of ${uptimeSla}% but dependency has ${minDepUptime}%`,
              dependency_uptimes: depFeatures
                .filter(dep => dep.metadata.constraints?.performance?.uptime_sla !== undefined)
                .map(dep => ({
                  feature_id: dep.feature_id,
                  uptime_sla: dep.metadata.constraints!.performance!.uptime_sla!
                }))
            });
          }
        }
      }
    }
  }

  // Check if constraints are consistent with requirements
  function checkRequirementConstraints(feature: Feature): void {
    const requirements = feature.metadata.requirements || [];
    const constraints = feature.metadata.constraints;

    const perfReqs = requirements.filter(
      r => r.type === 'non_functional' && r.category === 'performance'
    );

    if (perfReqs.length > 0 && constraints?.performance) {
      const reqThreshold = perfReqs[0].threshold;
      const constraintValue = constraints.performance.max_flow_duration_ms ||
                              constraints.performance.p95_latency_ms;

      if (reqThreshold !== undefined && constraintValue !== undefined &&
          reqThreshold !== constraintValue) {
        warnings.push({
          type: 'constraint_requirement_mismatch',
          feature_id: feature.feature_id,
          requirement_threshold: reqThreshold,
          constraint_value: constraintValue,
          message: 'Requirement threshold does not match constraint value'
        });
      }
    }
  }

  features.forEach(checkConstraintPropagation);
  features.filter(f => f.metadata.requirements && f.metadata.requirements.length > 0)
    .forEach(checkRequirementConstraints);

  return {
    status: errors.length === 0 ? 'pass' : 'fail',
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

