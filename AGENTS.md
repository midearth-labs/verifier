# Cursor Agent Configuration for Product Spec Verification

This document configures Cursor agents to work with the product specification verification system.

## Overview

The product spec system uses structured JSON files with:
- **Feature specifications** in `specs/` directory
- **JSON Schema validation** in `schemas/` directory  
- **TypeScript verification modules** in `verifiers/` directory
- **TypeScript query modules** in `queries/` directory
- **TypeScript command-line tools** in `tools/` directory

## Available Tools

### 1. Verification Tool (`npm run verify`)

Runs verification queries against feature specifications.

**Usage:**
```bash
# Verify all features
npm run verify all

# Verify specific feature
npm run verify FEAT-CHECKOUT-UX-001

# Verify specific feature with specific verifier
npm run verify FEAT-CHECKOUT-UX-001 verify-dependencies
```

**Alternative (direct tsx):**
```bash
# Using tsx directly
npx tsx tools/verify.ts all
npx tsx tools/verify.ts FEAT-CHECKOUT-UX-001 verify-dependencies
```

**Output:**
- Exit code: `0` = pass, `1+` = errors found
- JSON output with status, errors, and warnings

**Example:**
```bash
npm run verify all | jq '.status, .total_errors, .total_warnings'
```

### 2. Query Tool (`npm run query`)

Executes TypeScript queries against the feature specification database.

**Usage:**
```bash
# Run a query (query name without .ts extension)
npm run query find-circular-deps

# Run query with feature filter
npm run query list-features-by-facet FEAT-CHECKOUT-UX-001
```

**Alternative (direct tsx):**
```bash
npx tsx tools/query.ts find-circular-deps
npx tsx tools/query.ts list-features-by-facet FEAT-CHECKOUT-UX-001
```

**Available queries:**
- `find-circular-deps` - Find circular dependencies
- `find-orphaned-features` - Find orphaned references and isolated features
- `list-features-by-facet` - List features grouped by facet

**Output:**
- JSON results from the query
- Exit code: `0` = success, `1` = error

**Example:**
```bash
npm run query find-orphaned-features | jq '.orphaned_references'
```

**When to use `npm run query` vs `jq`:**
- **Use `npm run query`** for the specific pre-defined queries
- **Use `jq`** for general, ad-hoc specs data extraction:
  - Simple field extraction from manifest or feature files
  - Filtering features by status, owner, facet
  - Building dependency chains or visualizations
  - Quick data inspection and formatting

**Examples of `jq` usage:**
```bash
# Extract all feature IDs and titles
cat specs/manifest.json | jq -r '.features[] | "\(.feature_id) - \(.title)"'

# Find features with no upstream dependencies (top-level)
cat specs/manifest.json | jq -r '.features[] | select(.upstream_dependencies == null or .upstream_dependencies == []) | .feature_id'

# Build dependency chain visualization
cat specs/manifest.json | jq -r '.features[] | "\(.feature_id): upstream=[\(.upstream_dependencies // [] | join(", "))]"'

# Filter by status
cat specs/manifest.json | jq '.features[] | select(.status == "approved")'
```

### 3. Write Tool (`npm run write`)

Makes structured edits to feature JSON files.

**Usage:**
```bash
# Set a value at JSON path
npm run write set FEAT-CHECKOUT-UX-001 "metadata.status" '"approved"'

# Add to array
npm run write add FEAT-REQ-CHECKOUT-001 "metadata.requirements" '{"id":"REQ-011","type":"functional","description":"New requirement"}'

# Remove a value
npm run write remove FEAT-CHECKOUT-UX-001 "metadata.upstream_dependencies[0]"

# Apply JSON Patch
npm run write patch FEAT-CHECKOUT-UX-001 patch.json
```

**Alternative (direct tsx):**
```bash
npx tsx tools/write.ts set FEAT-CHECKOUT-UX-001 "metadata.status" '"approved"'
```

**Output:**
- JSON status with operation result
- Exit code: `0` = success, `1` = error
- Automatically validates JSON syntax

### 4. Markdown Conversion Tool (`npm run to-markdown`)

Converts feature JSON files to markdown documentation with clickable dependency links.

**Usage:**
```bash
# Generate markdown in default docs/ directory
npm run to-markdown

# Generate markdown in custom directory (using tsx directly)
npx tsx tools/to-markdown.ts /path/to/output
```

**Output:**
- Creates markdown files for each feature in the output directory
- Generates an index.md file with all features grouped by facet
- Converts all feature ID references (FEAT-*) to clickable markdown links
- Preserves prose content with dependency links converted to anchors

**Features:**
- Clickable dependency links between features
- Formatted constraints, requirements, and tests
- Navigation links between related features
- Index page grouped by facet

## Agent Workflow

### Understanding Data Structures

**Important**: Before working with feature JSON files, agents should read the appropriate schemas to understand the data structure. Schemas provide the authoritative definition of the data model and include descriptions for all properties.

**Schema files:**
- `schemas/feature-schema.json` - Structure for feature specifications
- `schemas/manifest-schema.json` - Structure for the manifest file
- `schemas/requirements-test-schema.json` - Structure for requirements and tests

**When to read schemas:**
- **Always first**: Read relevant schemas to understand the data structure before making edits
- **When unsure**: If you're uncertain about a property name, type, or required fields, check the schema
- **Before creating new data**: Understand the schema requirements before adding new features, requirements, or tests

**When to read actual JSON files:**
- **Only when necessary**: Read feature JSON files only when you need to see actual data values
- **For validation**: After making edits, use verification tools rather than manually reading files
- **For specific queries**: Use query tools to extract specific information rather than reading entire files

**Example:**
```bash
# ✅ Good: Read schema first to understand structure
cat schemas/feature-schema.json | jq '.properties.metadata.properties.requirements'

# ✅ Good: Use npm run query for specific queries
npm run query list-features-by-facet

# ✅ Good: Use jq for simple data extraction
cat specs/manifest.json | jq -r '.features[] | "\(.feature_id) - \(.title)"'

# ❌ Avoid: Reading entire feature files unless absolutely necessary
# cat specs/checkout/FEAT-CHECKOUT-UX-001.json
```

### When Making Changes to Feature Specs

1. **Understand the structure**: Read the relevant schema to understand the data model
   ```bash
   # Read feature schema to understand structure
   cat schemas/feature-schema.json | jq '.properties.metadata.properties'
   ```

2. **Query existing data**: Use query tools to understand current state (avoid reading raw JSON)
   ```bash
   npm run query list-features-by-facet
   ```

3. **Make edits**: Use `npm run write` for structured edits or edit JSON files directly (now that you understand the schema)

4. **After editing**: Always run verification
   ```bash
   npm run verify <feature-id>
   ```

5. **Iterate**: If verification fails, read error details and fix:
   ```bash
   npm run verify <feature-id> | jq '.errors[]'
   ```

6. **Continue until verification passes**: Agent should not consider task complete until verification returns exit code 0

7. **Update documentation**: After successful verification, regenerate markdown documentation to keep it in sync with the changes
   ```bash
   npm run to-markdown
   ```
   This ensures that all feature documentation, dependency links, and the index are up to date.

### Example Agent Task Flow

**Task**: "Add a new requirement REQ-011 to FEAT-REQ-CHECKOUT-001"

1. **Understand the schema structure** (read schema first):
   ```bash
   # Read the requirements schema to understand required fields and structure
   cat schemas/feature-schema.json | jq '.properties.metadata.properties.requirements.items.properties'
   ```
   This shows you:
   - Required fields: `id`, `type`, `description`
   - Optional fields: `category`, `priority`, `metric`, `threshold`, etc.
   - Field types and constraints (e.g., `id` must match pattern `^REQ-[0-9]+$`)

2. **Query to understand current state** (avoid reading raw JSON):
   ```bash
   # Use query tools to see what features exist
   npm run query list-features-by-facet
   ```

3. **Make the edit** (using write tool with schema knowledge):
   ```bash
   npm run write add FEAT-REQ-CHECKOUT-001 "metadata.requirements" '{"id":"REQ-011","type":"functional","description":"New requirement","priority":"P1","validated_by":[],"dependencies":[]}'
   ```

4. **Verify the change**:
   ```bash
   npm run verify FEAT-REQ-CHECKOUT-001
   ```

5. **If errors found**, read details and fix:
   ```bash
   npm run verify FEAT-REQ-CHECKOUT-001 | jq '.errors[] | .message'
   ```

6. **Repeat verification until pass** (exit code 0)

7. **Update documentation**:
   ```bash
   npm run to-markdown
   ```

**Note**: In this example, we only read the schema to understand structure. We didn't need to read the actual feature JSON file because:
- The schema told us the structure
- Query tools showed us what features exist
- The write tool handles the file operations
- Verification confirms the result

## Verification Modules

The system includes four main verifiers (TypeScript modules):

1. **verify-dependencies.ts**: Checks for circular dependencies, orphaned references, bidirectional consistency
2. **verify-constraints.ts**: Validates constraint feasibility and propagation
3. **verify-requirements.ts**: Ensures requirements have tests and validates traceability
4. **verify-prose-schema.ts**: Checks consistency between prose content and structured metadata

## Common Queries

### Find all features with missing tests
```bash
npm run query find-orphaned-features
```

### Check for circular dependencies
```bash
npm run query find-circular-deps
```

### List features by facet
```bash
npm run query list-features-by-facet
```

## Best Practices for Agents

1. **Read schemas first**: Always read the relevant schema files to understand data structure before working with JSON files
   - Schemas are the source of truth for data structure
   - They include descriptions explaining each property
   - They show required fields, types, and constraints
   - Only read actual JSON files when you need specific data values

2. **Always verify after edits**: Never skip the verification step

3. **Update documentation after successful changes**: After verification passes, run `npm run to-markdown` to regenerate all markdown documentation and keep it synchronized with the JSON specifications

4. **Read errors carefully**: Verification output includes specific error messages and paths

4. **Use structured tools when possible**: `npm run write` is safer than manual JSON editing

5. **Query before editing**: Use query tools to understand current state rather than reading raw JSON files

6. **Iterate until clean**: Don't consider the task done until verification passes

7. **Regenerate documentation**: Always run `npm run to-markdown` after successful feature changes to keep documentation synchronized

8. **Check both errors and warnings**: Warnings may indicate potential issues

9. **Prefer tools over manual file reading**: Use query and verification tools to get information rather than reading entire JSON files

10. **Choose the right query tool**: 
   - Use `npm run query` for specific, pre-defined queries
   - Use `jq` for general, ad-hoc specs data extraction (simple filtering, field extraction, dependency chains, quick inspection)

## File Structure Reference

```
verifier/
├── specs/
│   ├── manifest.json              # Feature discovery manifest
│   └── checkout/
│       └── FEAT-*.json            # Feature specifications
├── schemas/
│   ├── feature-schema.json        # Feature file schema (READ THIS FIRST to understand structure)
│   ├── manifest-schema.json      # Manifest schema (READ THIS FIRST to understand structure)
│   └── requirements-test-schema.json  # Requirements/test schema (READ THIS FIRST to understand structure)
├── verifiers/
│   ├── verify-dependencies.ts    # Dependency verification
│   ├── verify-constraints.ts     # Constraint verification
│   ├── verify-requirements.ts    # Requirements verification
│   └── verify-prose-schema.ts    # Prose-schema verification
├── queries/
│   ├── find-circular-deps.ts     # Find circular dependencies
│   ├── find-orphaned-features.ts # Find orphaned references
│   └── list-features-by-facet.ts # List by facet
├── tools/
│   ├── types.ts                  # Shared TypeScript types
│   ├── verify.ts                 # Main verification script
│   ├── query.ts                  # Query execution helper
│   ├── write.ts                  # Structured write tool
│   └── to-markdown.ts            # Markdown conversion tool
├── docs/                         # Generated markdown docs
├── package.json                  # npm scripts and dependencies
└── tsconfig.json                 # TypeScript configuration
```

## Prerequisites

- **Node.js**: Version 18+ recommended
- **npm**: Comes with Node.js
- **TypeScript dependencies**: Installed via `npm install`

**Installation:**
```bash
npm install
```

This will install:
- `tsx` - TypeScript execution
- `typescript` - TypeScript compiler
- `@types/node` - Node.js type definitions

**Note**: All tools are written in TypeScript and executed via `tsx`. No external CLI tools required.

## Troubleshooting

### "tsx not found" or "Cannot find module"
Run `npm install` to install dependencies.

### "TypeScript compilation errors"
Check that all TypeScript files are properly formatted. Run `npx tsc --noEmit` to check for type errors.

### Verification returns errors
Read the error details: `npm run verify <feature-id> | jq '.errors[]'`
Common issues:
- Circular dependencies
- Missing feature references
- Requirements without tests
- Constraint violations

### Write tool fails
Check JSON syntax: `jq . <feature-file>`
The write tool automatically validates JSON syntax before saving.

### Markdown conversion
Generate human-readable documentation: `npm run to-markdown`
Output will be in `docs/` directory by default
