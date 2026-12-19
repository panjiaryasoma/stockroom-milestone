# Stockroom Milestone — Professional PRD
Version 1.1 | 2026-12-17 | Owner: Panji Arya Soma / IF133 team | Status: implementation baseline
Changelog: 1.0 — isolate milestone from UTS; add authentication and role policy. 1.1 — include sanitized SQLite demonstration database for coursework assessment.

## Vision and audience
A local inventory workspace demonstrating the full UI → ASP.NET Core → SQLite request lifecycle to the IF133 lecturer. The baseline is the Stockroom UTS source at commit 6fa67e0, which lacks user authentication and uses the UTS project identifier.

## Scope and requirements
- FR-01: An administrator logs in with a configured local account; invalid credentials return 401, no token. Neither source nor database containing passwords is committed.
- FR-02: A valid signed access token (30 minutes) allows authenticated users to read products. A viewer can read/search/filter/sort/export but cannot mutate products; writes return 403. Missing, expired and invalid tokens return 401.
- FR-03: Administrator can create, read, update and delete products; existing constraints, 400/404/409 and durable persistence remain intact.
- FR-04: UI presents login, hides mutation actions for viewers, clears credentials on logout or 401, and shows the actual API error. A new browser refresh requires login again.
- FR-05: Migrations create Products and Users; no artificial FK. Password hashes are generated using ASP.NET Core password hashing. Demo accounts are seeded only when configured.
- FR-06: Swagger uses Stockroom API branding and bearer authorization for protected operations; README, CI, diagrams, test plan and known issues reflect the new project.
- FR-07: A separate public repository may be published with source, safe configuration and an empty-user SQLite demo artifact; the grading repository remains untouched.

## Acceptance / evidence
Build React and .NET; run frontend inventory checks and disposable backend smoke tests (login, unauthorized, forbidden, authorized CRUD, validation, duplicate, persistence); open Swagger and demonstrate actual UI. Capture real evidence after the run. Target: every required demonstration path works; no fabricated test results.

## Quality, implementation, risks and release
Retain React/TypeScript/Vite, ASP.NET Core, EF Core and SQLite. No migration to Angular without instructor confirmation. Use in-memory bearer token, validated signature/issuer/audience/lifetime, a local-only dev setup and environment-provided credentials. Passwords are never logged or stored as cleartext. Limit login attempts. Accessibility: labeled inputs, visible errors and keyboard controls. Production deployment, password recovery, token revocation, audit trail and multi-user concurrency are excluded; use HTTPS and an external identity provider before real production exposure.
Release as a clean source snapshot; rollback by keeping the original grading repo isolated and restoring a disposable local database or previous milestone commit. Confirm changes with group members and document contributions from real commits.
