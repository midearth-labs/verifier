# Fraud Detection System

**Feature ID:** `FEAT-FRAUD-001`  
**Facet:** `business_constraints`  
**Status:** `in_development`  
**Owner:** risk-compliance-team

## Dependencies

### Depends On

- [FEAT-PAY-001](./FEAT-PAY-001.md)
- [FEAT-CHECKOUT-UX-001](./FEAT-CHECKOUT-UX-001.md)

### Required By

- [FEAT-REQ-CHECKOUT-001](./FEAT-REQ-CHECKOUT-001.md)

## Constraints

**Performance:**
- Uptime SLA: 99.9%
**Reliability:**
- Uptime: 99.9%
- Applies To: business_hours
**Business:**
- Risk Score Range: 0-100
- Verification Threshold: 70
- Block Threshold: 90
- Compliance Required: true

## Overview

# Fraud Detection System

Our fraud detection system analyzes transaction patterns and user behavior to flag potentially fraudulent orders. The system must evaluate transactions within 500ms to maintain checkout flow performance ([FEAT-CHECKOUT-UX-001](./FEAT-CHECKOUT-UX-001.md)) requirements. When fraud is detected, users are presented with additional verification steps in the checkout UI.

The fraud system integrates with payment processing ([FEAT-PAY-001](./FEAT-PAY-001.md)) to receive transaction data and must return risk scores between 0-100. Scores above 70 trigger additional verification, scores above 90 block the transaction entirely.

All fraud decisions must be logged for regulatory compliance and reviewed by our compliance team. The system must maintain 99.9% uptime during business hours to avoid blocking legitimate transactions.

---

## Navigation

[← Back to Index](./index.md)
