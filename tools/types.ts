/**
 * Shared TypeScript types for the verifier system
 */

export interface FeatureInfo {
  feature_id: string;
  path: string;
  title: string;
  facet: string;
  status: string;
  owner: string;
  downstream_dependencies?: string[];
  upstream_dependencies?: string[];
}

export interface Manifest {
  version: string;
  last_updated: string;
  features: FeatureInfo[];
}

export interface Constraints {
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

export interface Requirement {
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

export interface Test {
  id: string;
  title: string;
  description: string;
  validates_requirements?: string[];
  test_steps?: string[];
  expected_result?: string;
  priority?: string;
}

export interface Feature {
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
    user_stories?: Array<{
      id: string;
      description: string;
      acceptance_criteria?: string[];
    }>;
  };
}

export interface VerificationResult {
  status: 'pass' | 'fail' | 'error';
  errors?: Array<{
    type: string;
    feature_id?: string;
    message: string;
    [key: string]: any;
  }>;
  warnings?: Array<{
    type: string;
    feature_id?: string;
    message: string;
    [key: string]: any;
  }>;
}

export interface CombinedData {
  manifest: Manifest;
  features: Feature[];
}

