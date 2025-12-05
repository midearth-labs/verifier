#!/usr/bin/env tsx
/**
 * Verify requirements - check that requirements have tests and validate traceability
 */

import { CombinedData, VerificationResult, Feature } from '../tools/types';

export function verifyRequirements(data: CombinedData): VerificationResult {
  const { features } = data;
  const errors: VerificationResult['errors'] = [];
  const warnings: VerificationResult['warnings'] = [];

  features.forEach(feature => {
    const requirements = feature.metadata.requirements || [];
    const tests = feature.metadata.requirements_tests || [];

    if (requirements.length === 0) return;

    // Build maps for quick lookup
    const testMap = new Map(tests.map(t => [t.id, t]));
    const reqMap = new Map(requirements.map(r => [r.id, r]));

    // Check if all requirements have tests
    requirements.forEach(req => {
      const validatedBy = req.validated_by || [];
      if (validatedBy.length === 0) {
        errors.push({
          type: 'requirement_without_test',
          feature_id: feature.feature_id,
          requirement_id: req.id,
          message: `Requirement ${req.id} has no associated tests`
        });
      }
    });

    // Check if all tests validate requirements
    tests.forEach(test => {
      const validatesReqs = test.validates_requirements || [];
      if (validatesReqs.length === 0) {
        warnings.push({
          type: 'orphaned_test',
          feature_id: feature.feature_id,
          test_id: test.id,
          message: `Test ${test.id} does not validate any requirements`
        });
      }
    });

    // Check bidirectional links
    requirements.forEach(req => {
      const reqId = req.id;
      const testIds = req.validated_by || [];

      testIds.forEach(testId => {
        const test = testMap.get(testId);
        if (test) {
          const validatesReqs = test.validates_requirements || [];
          if (!validatesReqs.includes(reqId)) {
            errors.push({
              type: 'test_requirement_mismatch',
              feature_id: feature.feature_id,
              requirement_id: reqId,
              test_id: testId,
              message: `Requirement ${reqId} lists test ${testId} but test does not validate this requirement`
            });
          }
        } else {
          errors.push({
            type: 'invalid_test_reference',
            feature_id: feature.feature_id,
            requirement_id: reqId,
            test_id: testId,
            message: `Requirement ${reqId} references non-existent test ${testId}`
          });
        }
      });
    });

    // Check if requirement IDs in tests exist
    tests.forEach(test => {
      const testId = test.id;
      const reqIds = test.validates_requirements || [];

      reqIds.forEach(reqId => {
        if (!reqMap.has(reqId)) {
          errors.push({
            type: 'invalid_requirement_reference',
            feature_id: feature.feature_id,
            test_id: testId,
            requirement_id: reqId,
            message: `Test ${testId} references non-existent requirement ${reqId}`
          });
        }
      });
    });

    // Check test coverage completeness
    const totalReqs = requirements.length;
    const coveredReqs = requirements.filter(r => (r.validated_by || []).length > 0).length;
    const coveragePct = totalReqs > 0 ? (coveredReqs / totalReqs) * 100 : 100;

    if (coveragePct < 100) {
      warnings.push({
        type: 'incomplete_test_coverage',
        feature_id: feature.feature_id,
        coverage_percentage: coveragePct,
        total_requirements: totalReqs,
        covered_requirements: coveredReqs,
        message: `Only ${coveragePct.toFixed(1)}% of requirements have tests`
      });
    }
  });

  return {
    status: errors.length === 0 ? 'pass' : 'fail',
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

