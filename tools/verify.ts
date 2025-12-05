#!/usr/bin/env tsx
/**
 * Verification script that runs verification queries and returns exit codes + JSON output
 */

import * as fs from 'fs';
import * as path from 'path';
import { CombinedData, VerificationResult } from './types';
import { verifyDependencies } from '../verifiers/verify-dependencies';
import { verifyConstraints } from '../verifiers/verify-constraints';
import { verifyRequirements } from '../verifiers/verify-requirements';
import { verifyProseSchema } from '../verifiers/verify-prose-schema';

const SCRIPT_DIR = __dirname;
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');
const SPECS_DIR = path.join(ROOT_DIR, 'specs');

// Parse arguments
const featureId = process.argv[2] || 'all';
const verifierName = process.argv[3] || 'all';

const MANIFEST_FILE = path.join(SPECS_DIR, 'manifest.json');
if (!fs.existsSync(MANIFEST_FILE)) {
  console.error(JSON.stringify({
    status: 'error',
    message: `manifest.json not found at ${MANIFEST_FILE}`
  }));
  process.exit(1);
}

// Load manifest
const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));

// Load features
let featurePaths: string[];
if (featureId === 'all') {
  featurePaths = manifest.features.map((f: any) => f.path);
} else {
  const featureInfo = manifest.features.find((f: any) => f.feature_id === featureId);
  if (!featureInfo) {
    console.error(JSON.stringify({
      status: 'error',
      message: `Feature ${featureId} not found in manifest`
    }));
    process.exit(1);
  }
  featurePaths = [featureInfo.path];
}

// Load all feature files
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

// Determine which verifiers to run
const verifiers: Record<string, (data: CombinedData) => VerificationResult> = {
  'verify-dependencies': verifyDependencies,
  'verify-constraints': verifyConstraints,
  'verify-requirements': verifyRequirements,
  'verify-prose-schema': verifyProseSchema
};

const verifiersToRun = verifierName === 'all'
  ? Object.keys(verifiers)
  : [verifierName];

// Run verifiers
const allErrors: any[] = [];
const allWarnings: any[] = [];
let hasErrors = false;
const verifierResults: any[] = [];

for (const verifier of verifiersToRun) {
  const verifierFn = verifiers[verifier];
  if (!verifierFn) {
    console.error(JSON.stringify({
      status: 'error',
      message: `Verifier ${verifier} not found`
    }));
    process.exit(1);
  }

  try {
    const result = verifierFn(combinedData);
    
    if (result.status !== 'pass') {
      hasErrors = true;
    }

    verifierResults.push(result);

    if (result.errors) {
      allErrors.push(...result.errors);
    }
    if (result.warnings) {
      allWarnings.push(...result.warnings);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    verifierResults.push({
      status: 'error',
      message: `Verifier ${verifier} execution failed: ${errorMessage}`
    });
    hasErrors = true;
  }
}

// Build final result
const finalResult = {
  status: hasErrors ? 'fail' : 'pass',
  feature_id: featureId,
  verifiers_run: verifiersToRun.length,
  total_errors: allErrors.length,
  total_warnings: allWarnings.length,
  verifier_results: verifierResults,
  errors: allErrors,
  warnings: allWarnings
};

// Output JSON result
console.log(JSON.stringify(finalResult, null, 2));

// Exit with appropriate code
process.exit(hasErrors ? 1 : 0);

