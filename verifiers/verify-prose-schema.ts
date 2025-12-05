#!/usr/bin/env tsx
/**
 * Verify prose schema - check consistency between prose content and structured metadata
 */

import { CombinedData, VerificationResult, Feature } from '../tools/types';

export function verifyProseSchema(data: CombinedData): VerificationResult {
  const { manifest, features } = data;
  const allFeatureIds = new Set(manifest.features.map(f => f.feature_id));
  const errors: VerificationResult['errors'] = [];
  const warnings: VerificationResult['warnings'] = [];

  // Extract feature IDs mentioned in prose (simple pattern matching)
  function extractFeatureRefs(text: string | undefined): string[] {
    if (!text) return [];
    const matches = text.match(/FEAT-[A-Z0-9-]+/g) || [];
    return Array.from(new Set(matches));
  }

  features.forEach(feature => {
    const featureId = feature.feature_id;
    const prose = feature.content?.overview || '';
    const schemaDeps = feature.metadata.downstream_dependencies || [];

    // Extract feature references from prose
    const proseRefs = extractFeatureRefs(prose);

    // Check if prose mentions features not in schema
    const proseOnlyRefs = proseRefs.filter(ref => !schemaDeps.includes(ref));
    proseOnlyRefs.forEach(ref => {
      warnings.push({
        type: 'prose_mentions_missing_dependency',
        feature_id: featureId,
        mentioned_feature: ref,
        message: `Prose mentions ${ref} but it's not in downstream_dependencies`
      });
    });

    // Check if schema has dependencies not mentioned in prose
    const schemaOnlyDeps = schemaDeps.filter(dep => !proseRefs.includes(dep));
    schemaOnlyDeps.forEach(dep => {
      warnings.push({
        type: 'schema_dependency_not_in_prose',
        feature_id: featureId,
        dependency: dep,
        message: `Schema lists ${dep} as dependency but prose doesn't mention it`
      });
    });

    // Check if prose references non-existent features
    const invalidRefs = proseRefs.filter(ref => !allFeatureIds.has(ref));
    invalidRefs.forEach(ref => {
      errors.push({
        type: 'prose_references_invalid_feature',
        feature_id: featureId,
        invalid_ref: ref,
        message: `Prose references non-existent feature ${ref}`
      });
    });
  });

  return {
    status: errors.length === 0 ? 'pass' : 'fail',
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

