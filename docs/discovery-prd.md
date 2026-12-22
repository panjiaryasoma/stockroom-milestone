# Stockroom — Discovery PRD
Version 2.0 | 22 December 2026 | Owner: Panji Arya Soma | Status: implemented

**Problem / stakeholders:** The individual IF133 CRUD Frontend assignment (Pertemuan 11) requires at least one frontend module that communicates with an existing backend. Stockroom already provides persistent inventory CRUD and authentication, so Products is the selected module.
**Value hypothesis:** Reuse the existing Stockroom backend and SQLite database to demonstrate a complete, authenticated CRUD workflow through an Angular frontend.
**Minimum outcome:** Angular routing, typed Product DTOs, HttpClient service, Reactive Forms validation, loading/error/empty/success feedback, role-based access, real CRUD evidence, a repeatable build/test and accurate implementation diagrams.
**Non-goals:** Production hosting, registration/account management, stock movement, audit history, schema changes or new modules.
**Constraints / risks:** .NET 10 and Node compatibility; secrets and runtime/test databases must not be published. The tracked SQLite demo fixture contains fictional products and no accounts. A refresh discards the in-memory token, so re-login is necessary. Verify actual builds and integration instead of assuming success.
**Validation:** Execute the Angular build, inventory checks, backend build, API smoke test and browser CRUD checks against a disposable SQLite copy.
**Gate:** Proceed with the Products module and existing backend; an additional application or database would duplicate working functionality.
