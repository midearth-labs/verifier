#!/usr/bin/env tsx
/**
 * List all features grouped by facet
 */

import { CombinedData } from '../tools/types';

export function listFeaturesByFacet(data: CombinedData): Record<string, Array<{
  facet: string;
  feature_id: string;
  title: string;
  status: string;
  owner: string;
}>> {
  const { features } = data;

  const grouped: Record<string, Array<{
    facet: string;
    feature_id: string;
    title: string;
    status: string;
    owner: string;
  }>> = {};

  features.forEach(feature => {
    const facet = feature.facet;
    if (!grouped[facet]) {
      grouped[facet] = [];
    }

    grouped[facet].push({
      facet: feature.facet,
      feature_id: feature.feature_id,
      title: feature.title,
      status: feature.metadata.status,
      owner: feature.metadata.owner
    });
  });

  return grouped;
}

