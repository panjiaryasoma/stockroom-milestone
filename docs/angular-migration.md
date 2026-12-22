# CRUD Frontend — Angular migration

**Owner:** Panji Arya Soma · **Version:** 1.0 · **Date:** 22 December 2026

## Discovery and decision
The individual CRUD assignment requires one frontend module connected to the backend. Stockroom already implements inventory and JWT roles, but uses React rather than Angular and has no dedicated detail/edit routes. Proceed with the existing milestone repository (approved by the owner), migrating only the presentation layer to Angular. A separate application or database would duplicate working functionality.

## Delivery and acceptance criteria
- Routes: /login, /products, /products/new, /products/:id, /products/:id/edit.
- Angular HttpClient and typed Product DTOs call the existing REST endpoints through a same-origin /api proxy.
- Admin creates, reads, updates and deletes persisted products; Viewer remains read-only. Token stays in memory.
- Reactive Forms validate input; UI shows loading, empty, error and success states, prevents repeat submissions, and confirms deletion.
- Preserve existing search, filters, sorting, CSV export, theme, seed database and backend trust boundaries.
- Verify TypeScript build, existing inventory unit checks, API smoke test, and manual UI/network CRUD. Direct route refresh must resolve the SPA; unauthenticated visitors return to login.
- No new modules, production hosting, accounts or schema changes. Git history and the original UTS repo remain untouched. Revert the migration commit if necessary.
