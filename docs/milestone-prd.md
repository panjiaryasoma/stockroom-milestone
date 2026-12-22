# Stockroom — Professional PRD
Version 2.0 | 22 December 2026 | Owner: Panji Arya Soma | Status: implemented
Changelog: 2.0 — align scope with the individual Angular CRUD Frontend assignment; retain the existing authenticated API and sanitized SQLite demonstration database.

## Vision and audience
A local inventory workspace demonstrating the full Angular frontend → ASP.NET Core Web API → SQLite request lifecycle to the IF133 lecturer. The scope builds on the existing Stockroom milestone and focuses on one complete Products module.

## Scope and requirements
- FR-01: An administrator logs in with a configured local account; invalid credentials return 401, no token. Neither source nor database containing passwords is committed.
- FR-02: A valid signed access token (30 minutes) allows authenticated users to read products. A viewer can read/search/filter/sort/export but cannot mutate products; writes return 403. Missing, expired and invalid tokens return 401.
- FR-03: Administrator can create, read, update and delete products. Existing constraints, 400/404/409 and durable persistence remain intact.
- FR-04: Angular routes cover login, product list, detail, creation and editing. Reactive Forms validate input; the UI hides mutation actions for viewers, clears credentials on logout or 401, and shows loading, empty, error and success states. A browser refresh requires login again.
- FR-05: Migrations create Products and Users; no artificial FK. Password hashes are generated using ASP.NET Core password hashing. Demo accounts are seeded only when configured.
- FR-06: Swagger uses Stockroom API branding and bearer authorization for protected operations. README, CI, diagrams, testing and verification documents reflect the Angular application.
- FR-07: The public repository contains source, safe configuration and a sanitized SQLite demo artifact with fictional products and zero user records.

## Acceptance / evidence
Build Angular and .NET; run frontend inventory checks, disposable backend smoke tests (login, unauthorized, forbidden, authorized CRUD, validation, duplicate and persistence) and real browser checks. Capture real UI and HTTP evidence for the individual submission. See [verification](verification.md) for completed checks and [test plan](testing.md) for repeatable scenarios.

## Quality, implementation, risks and release
Use Angular 20/TypeScript, Angular CLI, ASP.NET Core (.NET 10), Entity Framework Core and SQLite. Use in-memory bearer tokens, validated signature/issuer/audience/lifetime, a local-only dev setup and environment-provided credentials. Passwords are never logged or stored as cleartext. Login attempts are rate-limited. Accessibility: labeled inputs, visible errors and keyboard controls. Production deployment, password recovery, token revocation, audit trail and stock movements are outside the current release; use HTTPS and an established identity provider before production exposure.

Maintain source history and rollback through ordinary Git commits. Test on disposable database copies; never replace a runtime database containing real data.
