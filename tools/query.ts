#!/usr/bin/env tsx
/**
 * Query execution helper for queries
 */

import * as fs from 'fs';
import * as path from 'path';
import { CombinedData } from './types';
import { findCircularDeps } from '../queries/find-circular-deps';
import { findOrphanedFeatures } from '../queries/find-orphaned-features';
import { listFeaturesByFacet } from '../queries/list-features-by-facet';

const SCRIPT_DIR = __dirname;
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');
const SPECS_DIR = path.join(ROOT_DIR, 'specs');
const QUERIES_DIR = path.join(ROOT_DIR, 'queries');

// Parse arguments
const queryFile = process.argv[2];
const featureFilter = process.argv[3];

if (!queryFile) {
  console.error('Usage: tsx tools/query.ts <query-name> [feature-filter]');
  console.error('Example: tsx tools/query.ts find-circular-deps');
  process.exit(1);
}

// Resolve query name (remove .ts extension if present)
const queryName = queryFile.replace(/\.ts$/, '');

// Map query names to functions
const queries: Record<string, (data: CombinedData) => any> = {
  'find-circular-deps': findCircularDeps,
  'find-orphaned-features': findOrphanedFeatures,
  'list-features-by-facet': listFeaturesByFacet
};

const queryFn = queries[queryName];
if (!queryFn) {
  console.error(JSON.stringify({
    status: 'error',
    message: `Query ${queryName} not found. Available queries: ${Object.keys(queries).join(', ')}`
  }));
  process.exit(1);
}

const MANIFEST_FILE = path.join(SPECS_DIR, 'manifest.json');
if (!fs.existsSync(MANIFEST_FILE)) {
  console.error(JSON.stringify({
    status: 'error',
    message: 'manifest.json not found'
  }));
  process.exit(1);
}

// Load manifest
const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));

// Filter features if needed
let featureInfos = manifest.features;
if (featureFilter) {
  featureInfos = manifest.features.filter((f: any) =>
    f.feature_id === featureFilter || f.facet === featureFilter
  );
}

// Load feature files
const featurePaths = featureInfos.map((f: any) => f.path);
const features = featurePaths
  .map((featurePath: string) => {
    const fullPath = path.join(SPECS_DIR, featurePath);
    if (!fs.existsSync(fullPath)) {
      return null;
    }
    return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  })
  .filter((f: any) => f !== null);

const combinedData: CombinedData = {
  manifest,
  features
};

// Execute query
try {
  const result = queryFn(combinedData);
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(JSON.stringify({
    status: 'error',
    message: 'Query execution failed',
    details: error instanceof Error ? error.message : String(error)
  }));
  process.exit(1);
}

