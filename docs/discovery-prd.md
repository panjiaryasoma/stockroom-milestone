# Stockroom Milestone — Simple PRD
Version 1.0 | 2026-12-17 | Owner: Panji Arya Soma / IF133 team | Decision: proceed

**Problem / stakeholders:** The existing UTS inventory API is under assessment and already implements persistent product CRUD and a React UI. IF133 Tugas 5 requires an integrated, demonstrable application with authentication, authorization and evidence.
**Value hypothesis:** Reuse the proven product workflow without changing the UTS repository; show a protected full-stack flow and a clear next milestone.
**Minimum outcome:** Separate repository, neutral Stockroom branding, authenticated login, protected product API, role-based denial, migration, a repeatable build/smoke test and accurate implementation diagrams.
**Non-goals:** Replatforming to Angular unless the lecturer specifically requires it, production hosting, registration/account management, stock movement, audit history, extensive UI redesign.
**Constraints / risks:** .NET 10 and Node compatibility; secrets and runtime/test databases must not be published; a sanitized SQLite demo fixture may be included; React acceptance is pending lecturer confirmation. Existing source is publicly accessible; actual build and integration must be verified, not assumed.
**Validation:** Re-run existing CRUD tests plus login/error/role cases and verify both builds. Confirm original repo remains unchanged.
**Gate:** Proceed because the existing app already serves the inventory workflow and a small extension addresses the milestone more efficiently than a rewrite.
