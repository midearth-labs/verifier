{
  "status": "fail",
  "feature_id": "all",
  "verifiers_run": 4,
  "total_errors": 12,
  "total_warnings": 5,
  "verifier_results": [
    {
      "status": "fail",
      "errors": [
        {
          "type": "orphaned_reference",
          "feature_id": "FEAT-NOTIF-001",
          "message": "Referenced feature does not exist in manifest: FEAT-NOTIF-001"
        },
        {
          "type": "orphaned_reference",
          "feature_id": "FEAT-INVENTORY-001",
          "message": "Referenced feature does not exist in manifest: FEAT-INVENTORY-001"
        },
        {
          "type": "orphaned_reference",
          "feature_id": "FEAT-AUDIT-001",
          "message": "Referenced feature does not exist in manifest: FEAT-AUDIT-001"
        },
        {
          "type": "orphaned_requirement_dependency",
          "feature_id": "FEAT-REQ-CHECKOUT-001",
          "requirement_id": "REQ-004",
          "dependency": "FEAT-NOTIF-001",
          "message": "Requirement REQ-004 in feature FEAT-REQ-CHECKOUT-001 references non-existent feature: FEAT-NOTIF-001"
        }
      ]
    },
    {
      "status": "fail",
      "errors": [
        {
          "type": "constraint_violation",
          "feature_id": "FEAT-PAY-001",
          "constraint_type": "performance",
          "message": "Feature requires uptime_sla of 99.95% but dependency has 99.9%",
          "dependency_uptimes": [
            {
              "feature_id": "FEAT-FRAUD-001",
              "uptime_sla": 99.9
            }
          ]
        }
      ]
    },
    {
      "status": "fail",
      "errors": [
        {
          "type": "requirement_without_test",
          "feature_id": "FEAT-CART-001",
          "requirement_id": "REQ-001",
          "message": "Requirement REQ-001 has no associated tests"
        },
        {
          "type": "requirement_without_test",
          "feature_id": "FEAT-CART-001",
          "requirement_id": "REQ-002",
          "message": "Requirement REQ-002 has no associated tests"
        },
        {
          "type": "requirement_without_test",
          "feature_id": "FEAT-CART-001",
          "requirement_id": "REQ-003",
          "message": "Requirement REQ-003 has no associated tests"
        },
        {
          "type": "requirement_without_test",
          "feature_id": "FEAT-CART-001",
          "requirement_id": "REQ-004",
          "message": "Requirement REQ-004 has no associated tests"
        },
        {
          "type": "requirement_without_test",
          "feature_id": "FEAT-CART-001",
          "requirement_id": "REQ-005",
          "message": "Requirement REQ-005 has no associated tests"
        }
      ],
      "warnings": [
        {
          "type": "incomplete_test_coverage",
          "feature_id": "FEAT-CART-001",
          "coverage_percentage": 0,
          "total_requirements": 5,
          "covered_requirements": 0,
          "message": "Only 0.0% of requirements have tests"
        }
      ]
    },
    {
      "status": "fail",
      "errors": [
        {
          "type": "prose_references_invalid_feature",
          "feature_id": "FEAT-CHECKOUT-UX-001",
          "invalid_ref": "FEAT-NOTIF-001",
          "message": "Prose references non-existent feature FEAT-NOTIF-001"
        },
        {
          "type": "prose_references_invalid_feature",
          "feature_id": "FEAT-PAY-001",
          "invalid_ref": "FEAT-AUDIT-001",
          "message": "Prose references non-existent feature FEAT-AUDIT-001"
        }
      ],
      "warnings": [
        {
          "type": "schema_dependency_not_in_prose",
          "feature_id": "FEAT-CHECKOUT-UX-001",
          "dependency": "FEAT-INVENTORY-001",
          "message": "Schema lists FEAT-INVENTORY-001 as dependency but prose doesn't mention it"
        },
        {
          "type": "prose_mentions_missing_dependency",
          "feature_id": "FEAT-PAY-001",
          "mentioned_feature": "FEAT-CHECKOUT-UX-001",
          "message": "Prose mentions FEAT-CHECKOUT-UX-001 but it's not in downstream_dependencies"
        },
        {
          "type": "prose_mentions_missing_dependency",
          "feature_id": "FEAT-FRAUD-001",
          "mentioned_feature": "FEAT-CHECKOUT-UX-001",
          "message": "Prose mentions FEAT-CHECKOUT-UX-001 but it's not in downstream_dependencies"
        },
        {
          "type": "prose_mentions_missing_dependency",
          "feature_id": "FEAT-FRAUD-001",
          "mentioned_feature": "FEAT-PAY-001",
          "message": "Prose mentions FEAT-PAY-001 but it's not in downstream_dependencies"
        }
      ]
    }
  ],
  "errors": [
    {
      "type": "orphaned_reference",
      "feature_id": "FEAT-NOTIF-001",
      "message": "Referenced feature does not exist in manifest: FEAT-NOTIF-001"
    },
    {
      "type": "orphaned_reference",
      "feature_id": "FEAT-INVENTORY-001",
      "message": "Referenced feature does not exist in manifest: FEAT-INVENTORY-001"
    },
    {
      "type": "orphaned_reference",
      "feature_id": "FEAT-AUDIT-001",
      "message": "Referenced feature does not exist in manifest: FEAT-AUDIT-001"
    },
    {
      "type": "orphaned_requirement_dependency",
      "feature_id": "FEAT-REQ-CHECKOUT-001",
      "requirement_id": "REQ-004",
      "dependency": "FEAT-NOTIF-001",
      "message": "Requirement REQ-004 in feature FEAT-REQ-CHECKOUT-001 references non-existent feature: FEAT-NOTIF-001"
    },
    {
      "type": "constraint_violation",
      "feature_id": "FEAT-PAY-001",
      "constraint_type": "performance",
      "message": "Feature requires uptime_sla of 99.95% but dependency has 99.9%",
      "dependency_uptimes": [
        {
          "feature_id": "FEAT-FRAUD-001",
          "uptime_sla": 99.9
        }
      ]
    },
    {
      "type": "requirement_without_test",
      "feature_id": "FEAT-CART-001",
      "requirement_id": "REQ-001",
      "message": "Requirement REQ-001 has no associated tests"
    },
    {
      "type": "requirement_without_test",
      "feature_id": "FEAT-CART-001",
      "requirement_id": "REQ-002",
      "message": "Requirement REQ-002 has no associated tests"
    },
    {
      "type": "requirement_without_test",
      "feature_id": "FEAT-CART-001",
      "requirement_id": "REQ-003",
      "message": "Requirement REQ-003 has no associated tests"
    },
    {
      "type": "requirement_without_test",
      "feature_id": "FEAT-CART-001",
      "requirement_id": "REQ-004",
      "message": "Requirement REQ-004 has no associated tests"
    },
    {
      "type": "requirement_without_test",
      "feature_id": "FEAT-CART-001",
      "requirement_id": "REQ-005",
      "message": "Requirement REQ-005 has no associated tests"
    },
    {
      "type": "prose_references_invalid_feature",
      "feature_id": "FEAT-CHECKOUT-UX-001",
      "invalid_ref": "FEAT-NOTIF-001",
      "message": "Prose references non-existent feature FEAT-NOTIF-001"
    },
    {
      "type": "prose_references_invalid_feature",
      "feature_id": "FEAT-PAY-001",
      "invalid_ref": "FEAT-AUDIT-001",
      "message": "Prose references non-existent feature FEAT-AUDIT-001"
    }
  ],
  "warnings": [
    {
      "type": "incomplete_test_coverage",
      "feature_id": "FEAT-CART-001",
      "coverage_percentage": 0,
      "total_requirements": 5,
      "covered_requirements": 0,
      "message": "Only 0.0% of requirements have tests"
    },
    {
      "type": "schema_dependency_not_in_prose",
      "feature_id": "FEAT-CHECKOUT-UX-001",
      "dependency": "FEAT-INVENTORY-001",
      "message": "Schema lists FEAT-INVENTORY-001 as dependency but prose doesn't mention it"
    },
    {
      "type": "prose_mentions_missing_dependency",
      "feature_id": "FEAT-PAY-001",
      "mentioned_feature": "FEAT-CHECKOUT-UX-001",
      "message": "Prose mentions FEAT-CHECKOUT-UX-001 but it's not in downstream_dependencies"
    },
    {
      "type": "prose_mentions_missing_dependency",
      "feature_id": "FEAT-FRAUD-001",
      "mentioned_feature": "FEAT-CHECKOUT-UX-001",
      "message": "Prose mentions FEAT-CHECKOUT-UX-001 but it's not in downstream_dependencies"
    },
    {
      "type": "prose_mentions_missing_dependency",
      "feature_id": "FEAT-FRAUD-001",
      "mentioned_feature": "FEAT-PAY-001",
      "message": "Prose mentions FEAT-PAY-001 but it's not in downstream_dependencies"
    }
  ]
}