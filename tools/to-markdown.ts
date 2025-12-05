#!/usr/bin/env tsx
/**
 * Convert feature JSON files to markdown with clickable dependency links
 * Uses TypeScript for all transformations
 */

import * as fs from 'fs';
import * as path from 'path';

interface FeatureInfo {
  feature_id: string;
  path: string;
  title: string;
  facet: string;
  status: string;
  owner: string;
  downstream_dependencies?: string[];
  upstream_dependencies?: string[];
}

interface Manifest {
  version: string;
  last_updated: string;
  features: FeatureInfo[];
}

interface Constraints {
  performance?: {
    max_latency_ms?: number;
    p95_latency_ms?: number;
    max_flow_duration_ms?: number;
    max_timeout_ms?: number;
    uptime_sla?: number;
    excludes?: string[];
  };
  security?: {
    pci_dss_level?: string;
    encryption_required?: boolean;
    tls_min_version?: string;
    card_storage_prohibited?: boolean;
    requires_audit?: boolean;
  };
  reliability?: {
    uptime_percentage?: number;
    retry_strategy?: string;
    max_retries?: number;
    applies_to?: string;
  };
  business?: {
    risk_score_range?: {
      min: number;
      max: number;
    };
    verification_threshold?: number;
    block_threshold?: number;
    compliance_required?: boolean;
  };
  ux?: {
    max_error_message_display_ms?: number;
    required_accessibility_level?: string;
  };
}

interface Requirement {
  id: string;
  type: string;
  description: string;
  category?: string;
  priority?: string;
  metric?: string;
  threshold?: number;
  validated_by?: string[];
  dependencies?: string[];
}

interface Test {
  id: string;
  title: string;
  description: string;
  validates_requirements?: string[];
  test_steps?: string[];
  expected_result?: string;
  priority?: string;
}

interface Feature {
  feature_id: string;
  title: string;
  facet: string;
  metadata: {
    owner: string;
    status: string;
    downstream_dependencies?: string[];
    upstream_dependencies?: string[];
    constraints?: Constraints;
    requirements?: Requirement[];
    requirements_tests?: Test[];
  };
  content?: {
    overview?: string;
    requirements_detail?: string;
    requirements_tests_detail?: string;
  };
}

const SCRIPT_DIR = __dirname;
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');
const SPECS_DIR = path.join(ROOT_DIR, 'specs');
const OUTPUT_DIR = process.argv[2] || path.join(ROOT_DIR, 'docs');

// Helper function to convert feature ID to markdown link
function featureLink(featureId: string, manifest: Manifest): string {
  const found = manifest.features.find(f => f.feature_id === featureId);
  if (found) {
    const basename = path.basename(found.path, '.json');
    return `[${featureId}](./${basename}.md)`;
  }
  return `\`${featureId}\``;
}

// Convert feature IDs in text to links
function convertProse(text: string | undefined, manifest: Manifest): string {
  if (!text) return '';
  
  let result = text;
  for (const feature of manifest.features) {
    const link = featureLink(feature.feature_id, manifest);
    result = result.replace(new RegExp(feature.feature_id, 'g'), link);
  }
  return result;
}

// Format dependencies as markdown list
function formatDeps(deps: string[] | undefined, manifest: Manifest): string {
  if (!deps || deps.length === 0) {
    return 'None\n';
  }
  return deps.map(dep => `- ${featureLink(dep, manifest)}\n`).join('');
}

// Format constraints
function formatConstraints(constraints: Constraints | undefined): string {
  if (!constraints) return 'None\n';
  
  let result = '';
  
  if (constraints.performance) {
    result += '**Performance:**\n';
    if (constraints.performance.max_latency_ms) {
      result += `- Max Latency: ${constraints.performance.max_latency_ms}ms\n`;
    }
    if (constraints.performance.p95_latency_ms) {
      result += `- P95 Latency: ${constraints.performance.p95_latency_ms}ms\n`;
    }
    if (constraints.performance.max_flow_duration_ms) {
      result += `- Max Flow Duration: ${constraints.performance.max_flow_duration_ms}ms\n`;
    }
    if (constraints.performance.max_timeout_ms) {
      result += `- Max Timeout: ${constraints.performance.max_timeout_ms}ms\n`;
    }
    if (constraints.performance.uptime_sla) {
      result += `- Uptime SLA: ${constraints.performance.uptime_sla}%\n`;
    }
    if (constraints.performance.excludes && constraints.performance.excludes.length > 0) {
      result += `- Excludes: ${constraints.performance.excludes.join(', ')}\n`;
    }
  }
  
  if (constraints.security) {
    result += '**Security:**\n';
    if (constraints.security.pci_dss_level) {
      result += `- PCI-DSS Level: ${constraints.security.pci_dss_level}\n`;
    }
    if (constraints.security.encryption_required !== undefined) {
      result += `- Encryption Required: ${constraints.security.encryption_required}\n`;
    }
    if (constraints.security.tls_min_version) {
      result += `- TLS Min Version: ${constraints.security.tls_min_version}\n`;
    }
    if (constraints.security.card_storage_prohibited !== undefined) {
      result += `- Card Storage Prohibited: ${constraints.security.card_storage_prohibited}\n`;
    }
    if (constraints.security.requires_audit !== undefined) {
      result += `- Requires Audit: ${constraints.security.requires_audit}\n`;
    }
  }
  
  if (constraints.reliability) {
    result += '**Reliability:**\n';
    if (constraints.reliability.uptime_percentage) {
      result += `- Uptime: ${constraints.reliability.uptime_percentage}%\n`;
    }
    if (constraints.reliability.retry_strategy) {
      result += `- Retry Strategy: ${constraints.reliability.retry_strategy}\n`;
    }
    if (constraints.reliability.max_retries) {
      result += `- Max Retries: ${constraints.reliability.max_retries}\n`;
    }
    if (constraints.reliability.applies_to) {
      result += `- Applies To: ${constraints.reliability.applies_to}\n`;
    }
  }
  
  if (constraints.business) {
    result += '**Business:**\n';
    if (constraints.business.risk_score_range) {
      result += `- Risk Score Range: ${constraints.business.risk_score_range.min}-${constraints.business.risk_score_range.max}\n`;
    }
    if (constraints.business.verification_threshold) {
      result += `- Verification Threshold: ${constraints.business.verification_threshold}\n`;
    }
    if (constraints.business.block_threshold) {
      result += `- Block Threshold: ${constraints.business.block_threshold}\n`;
    }
    if (constraints.business.compliance_required !== undefined) {
      result += `- Compliance Required: ${constraints.business.compliance_required}\n`;
    }
  }
  
  if (constraints.ux) {
    result += '**UX:**\n';
    if (constraints.ux.max_error_message_display_ms) {
      result += `- Max Error Display: ${constraints.ux.max_error_message_display_ms}ms\n`;
    }
    if (constraints.ux.required_accessibility_level) {
      result += `- Accessibility Level: ${constraints.ux.required_accessibility_level}\n`;
    }
  }
  
  return result || 'None\n';
}

// Format requirements
function formatRequirements(requirements: Requirement[] | undefined): string {
  if (!requirements || requirements.length === 0) {
    return 'None\n';
  }
  
  return requirements.map(req => {
    let result = `### ${req.id}: ${req.description}\n`;
    result += `- **Type:** ${req.type}\n`;
    if (req.category) {
      result += `- **Category:** ${req.category}\n`;
    }
    if (req.priority) {
      result += `- **Priority:** ${req.priority}\n`;
    }
    if (req.metric) {
      result += `- **Metric:** ${req.metric}\n`;
    }
    if (req.threshold) {
      result += `- **Threshold:** ${req.threshold}\n`;
    }
    if (req.validated_by && req.validated_by.length > 0) {
      result += `- **Validated By:** ${req.validated_by.join(', ')}\n`;
    }
    if (req.dependencies && req.dependencies.length > 0) {
      result += `- **Dependencies:** ${req.dependencies.join(', ')}\n`;
    }
    result += '\n';
    return result;
  }).join('');
}

// Format requirements tests
function formatTests(tests: Test[] | undefined): string {
  if (!tests || tests.length === 0) {
    return 'None\n';
  }
  
  return tests.map(test => {
    let result = `### ${test.id}: ${test.title}\n`;
    result += `**Description:** ${test.description}\n\n`;
    
    if (test.validates_requirements && test.validates_requirements.length > 0) {
      result += `**Validates Requirements:** ${test.validates_requirements.join(', ')}\n\n`;
    }
    
    if (test.test_steps && test.test_steps.length > 0) {
      result += '**Test Steps:**\n';
      result += test.test_steps.map((step, index) => `${index + 1}. ${step}\n`).join('');
      result += '\n';
    }
    
    if (test.expected_result) {
      result += `**Expected Result:** ${test.expected_result}\n\n`;
    }
    
    if (test.priority) {
      result += `**Priority:** ${test.priority}\n\n`;
    }
    
    return result;
  }).join('');
}

// Generate markdown for a feature
function generateFeatureMarkdown(feature: Feature, manifest: Manifest): string {
  let markdown = `# ${feature.title}\n\n`;
  markdown += `**Feature ID:** \`${feature.feature_id}\`  \n`;
  markdown += `**Facet:** \`${feature.facet}\`  \n`;
  markdown += `**Status:** \`${feature.metadata.status}\`  \n`;
  markdown += `**Owner:** ${feature.metadata.owner}\n\n`;
  
  // Dependencies
  markdown += '## Dependencies\n\n';
  const hasUpstream = feature.metadata.upstream_dependencies && feature.metadata.upstream_dependencies.length > 0;
  
  // Compute "Required By" from manifest - features that list this feature in their upstream_dependencies
  const requiredBy = manifest.features.filter(f => 
    f.upstream_dependencies && f.upstream_dependencies.includes(feature.feature_id)
  ).map(f => f.feature_id);
  const hasRequiredBy = requiredBy.length > 0;
  
  if (hasUpstream) {
    markdown += '### Depends On\n\n';
    markdown += formatDeps(feature.metadata.upstream_dependencies, manifest);
    markdown += '\n';
  }
  
  if (hasRequiredBy) {
    markdown += '### Required By\n\n';
    markdown += formatDeps(requiredBy, manifest);
    markdown += '\n';
  }
  
  if (!hasUpstream && !hasRequiredBy) {
    markdown += 'No dependencies\n\n';
  }
  
  // Constraints
  markdown += '## Constraints\n\n';
  markdown += formatConstraints(feature.metadata.constraints);
  markdown += '\n';
  
  // Overview
  if (feature.content?.overview) {
    markdown += '## Overview\n\n';
    markdown += convertProse(feature.content.overview, manifest);
    markdown += '\n\n';
  }
  
  // Requirements
  const hasRequirementsDetail = !!feature.content?.requirements_detail;
  const hasRequirements = !!feature.metadata.requirements && feature.metadata.requirements.length > 0;
  if (hasRequirementsDetail || hasRequirements) {
    markdown += '## Requirements\n\n';
    if (hasRequirementsDetail) {
      markdown += convertProse(feature.content.requirements_detail, manifest);
      markdown += '\n\n';
    }
    if (hasRequirements) {
      markdown += formatRequirements(feature.metadata.requirements);
    }
  }
  
  // Requirements Tests
  const hasTestsDetail = !!feature.content?.requirements_tests_detail;
  const hasTests = !!feature.metadata.requirements_tests && feature.metadata.requirements_tests.length > 0;
  if (hasTestsDetail || hasTests) {
    markdown += '## Requirements Tests\n\n';
    if (hasTestsDetail) {
      markdown += convertProse(feature.content.requirements_tests_detail, manifest);
      markdown += '\n\n';
    }
    if (hasTests) {
      markdown += formatTests(feature.metadata.requirements_tests);
    }
  }
  
  // Navigation
  markdown += '---\n\n';
  markdown += '## Navigation\n\n';
  markdown += '[← Back to Index](./index.md)\n';
  
  return markdown;
}

// Generate index markdown
function generateIndexMarkdown(manifest: Manifest): string {
  let markdown = '# Product Specifications Index\n\n';
  markdown += '## Features by Facet\n\n';
  
  // Group features by facet
  const facetGroups = new Map<string, FeatureInfo[]>();
  for (const feature of manifest.features) {
    if (!facetGroups.has(feature.facet)) {
      facetGroups.set(feature.facet, []);
    }
    facetGroups.get(feature.facet)!.push(feature);
  }
  
  // Sort facets and generate sections
  const sortedFacets = Array.from(facetGroups.keys()).sort();
  for (const facet of sortedFacets) {
    const facetName = facet.replace(/_/g, ' ').toUpperCase();
    markdown += `### ${facetName}\n\n`;
    
    const features = facetGroups.get(facet)!;
    for (const feature of features) {
      const basename = path.basename(feature.path, '.json');
      markdown += `- [${feature.title}](./${basename}.md) - \`${feature.feature_id}\` - \`${feature.status}\`\n`;
    }
    markdown += '\n';
  }
  
  markdown += '---\n\n';
  markdown += '*Generated by tools/to-markdown.ts*\n';
  
  return markdown;
}

// Main execution
const MANIFEST_FILE = path.join(SPECS_DIR, 'manifest.json');
if (!fs.existsSync(MANIFEST_FILE)) {
  console.error('Error: manifest.json not found');
  process.exit(1);
}

// Create output directory
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Load manifest
const manifest: Manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));

// Process each feature
for (const featureInfo of manifest.features) {
  const featurePath = path.join(SPECS_DIR, featureInfo.path);
  
  if (!fs.existsSync(featurePath)) {
    console.warn(`Warning: Feature file not found: ${featurePath}`);
    continue;
  }
  
  // Load feature JSON
  const feature: Feature = JSON.parse(fs.readFileSync(featurePath, 'utf8'));
  
  // Generate markdown
  const basename = path.basename(featureInfo.path, '.json');
  const outputFile = path.join(OUTPUT_DIR, `${basename}.md`);
  
  try {
    const markdown = generateFeatureMarkdown(feature, manifest);
    fs.writeFileSync(outputFile, markdown, 'utf8');
    console.log(`Generated: ${outputFile}`);
  } catch (error) {
    console.error(`Error processing ${featureInfo.feature_id}:`, error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

// Generate index file
const indexFile = path.join(OUTPUT_DIR, 'index.md');
try {
  const indexMarkdown = generateIndexMarkdown(manifest);
  fs.writeFileSync(indexFile, indexMarkdown, 'utf8');
  console.log(`Generated: ${indexFile}`);
} catch (error) {
  console.error('Error generating index:', error instanceof Error ? error.message : String(error));
  process.exit(1);
}

console.log('');
console.log(`Markdown documentation generated in: ${OUTPUT_DIR}`);

