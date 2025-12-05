#!/usr/bin/env tsx
/**
 * Write tool for making structured edits to feature JSON files
 */

import * as fs from 'fs';
import * as path from 'path';
import { Manifest } from './types';

const SCRIPT_DIR = __dirname;
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');
const SPECS_DIR = path.join(ROOT_DIR, 'specs');

// Parse arguments
const operation = process.argv[2];
const featureId = process.argv[3];

if (!operation || !featureId) {
  console.error('Usage: tsx tools/write.ts <operation> <feature-id> [args...]');
  console.error('Operations:');
  console.error('  set <feature-id> <json-path> <value>  - Set a value at JSON path');
  console.error('  add <feature-id> <json-path> <value> - Add to array at JSON path');
  console.error('  remove <feature-id> <json-path>       - Remove value at JSON path');
  console.error('  patch <feature-id> <patch-file>      - Apply JSON Patch from file');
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

// Load manifest and find feature
const manifest: Manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
const featureInfo = manifest.features.find(f => f.feature_id === featureId);

if (!featureInfo) {
  console.error(JSON.stringify({
    status: 'error',
    message: `Feature ${featureId} not found in manifest`
  }));
  process.exit(1);
}

const featureFile = path.join(SPECS_DIR, featureInfo.path);
if (!fs.existsSync(featureFile)) {
  console.error(JSON.stringify({
    status: 'error',
    message: `Feature file not found: ${featureFile}`
  }));
  process.exit(1);
}

// Backup original file
const backupFile = `${featureFile}.bak`;
fs.copyFileSync(featureFile, backupFile);

// Load feature JSON
let feature: any = JSON.parse(fs.readFileSync(featureFile, 'utf8'));

// Helper function to set nested value
function setNestedValue(obj: any, path: string, value: any): void {
  const parts = path.split('.');
  const last = parts.pop()!;
  let current = obj;
  
  for (const part of parts) {
    if (!(part in current) || typeof current[part] !== 'object') {
      current[part] = {};
    }
    current = current[part];
  }
  
  current[last] = value;
}

// Helper function to get nested value
function getNestedValue(obj: any, path: string): any {
  const parts = path.split('.');
  let current = obj;
  
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = current[part];
  }
  
  return current;
}

// Perform operation
try {
  switch (operation) {
    case 'set': {
      const jsonPath = process.argv[4];
      const valueStr = process.argv[5];
      
      if (!jsonPath || valueStr === undefined) {
        throw new Error('Missing json-path or value');
      }
      
      // Parse value as JSON if it looks like JSON, otherwise use as string
      let value: any;
      try {
        value = JSON.parse(valueStr);
      } catch {
        value = valueStr;
      }
      
      setNestedValue(feature, jsonPath, value);
      break;
    }
    
    case 'add': {
      const jsonPath = process.argv[4];
      const valueStr = process.argv[5];
      
      if (!jsonPath || valueStr === undefined) {
        throw new Error('Missing json-path or value');
      }
      
      // Parse value as JSON
      const value = JSON.parse(valueStr);
      const array = getNestedValue(feature, jsonPath);
      
      if (!Array.isArray(array)) {
        throw new Error(`Path ${jsonPath} does not point to an array`);
      }
      
      array.push(value);
      break;
    }
    
    case 'remove': {
      const jsonPath = process.argv[4];
      
      if (!jsonPath) {
        throw new Error('Missing json-path');
      }
      
      const parts = jsonPath.split('.');
      const last = parts.pop()!;
      let current = feature;
      
      for (const part of parts) {
        if (current === null || current === undefined || typeof current !== 'object') {
          throw new Error(`Path ${jsonPath} is invalid`);
        }
        current = current[part];
      }
      
      if (Array.isArray(current)) {
        const index = parseInt(last, 10);
        if (isNaN(index)) {
          throw new Error(`Cannot remove from array with non-numeric index: ${last}`);
        }
        current.splice(index, 1);
      } else if (typeof current === 'object' && current !== null) {
        delete current[last];
      } else {
        throw new Error(`Path ${jsonPath} is invalid`);
      }
      break;
    }
    
    case 'patch': {
      const patchFile = process.argv[4];
      
      if (!patchFile) {
        throw new Error('Missing patch-file');
      }
      
      if (!fs.existsSync(patchFile)) {
        throw new Error(`Patch file not found: ${patchFile}`);
      }
      
      const patch = JSON.parse(fs.readFileSync(patchFile, 'utf8'));
      
      // Simple merge patch
      function applyPatch(target: any, patch: any): any {
        if (Array.isArray(patch)) {
          // JSON Patch format
          for (const op of patch) {
            if (op.op === 'add') {
              setNestedValue(target, op.path.replace(/^\//, '').replace(/\//g, '.'), op.value);
            } else if (op.op === 'replace') {
              setNestedValue(target, op.path.replace(/^\//, '').replace(/\//g, '.'), op.value);
            } else if (op.op === 'remove') {
              const path = op.path.replace(/^\//, '').replace(/\//g, '.');
              const parts = path.split('.');
              const last = parts.pop()!;
              let current = target;
              for (const part of parts) {
                current = current[part];
              }
              if (Array.isArray(current)) {
                current.splice(parseInt(last, 10), 1);
              } else {
                delete current[last];
              }
            }
          }
        } else {
          // Simple merge
          Object.assign(target, patch);
        }
        return target;
      }
      
      feature = applyPatch(feature, patch);
      break;
    }
    
    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
  
  // Validate JSON syntax
  const jsonStr = JSON.stringify(feature, null, 2);
  JSON.parse(jsonStr); // Will throw if invalid
  
  // Write updated file
  fs.writeFileSync(featureFile, jsonStr, 'utf8');
  
  // Output success
  console.log(JSON.stringify({
    status: 'success',
    feature_id: featureId,
    operation: operation,
    file: featureFile
  }));
  
  // Remove backup on success
  fs.unlinkSync(backupFile);
  
} catch (error) {
  // Restore backup on error
  if (fs.existsSync(backupFile)) {
    fs.copyFileSync(backupFile, featureFile);
    fs.unlinkSync(backupFile);
  }
  
  console.error(JSON.stringify({
    status: 'error',
    message: error instanceof Error ? error.message : String(error)
  }));
  process.exit(1);
}

