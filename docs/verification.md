# Milestone verification — 2026-12-17

Run against a disposable SQLite database with independently generated admin/viewer passwords. No login credentials, tokens, test databases or generated files are committed.

| Check | Result |
| --- | --- |
| Frontend inventory unit tests | PASS, 4/4 |
| Frontend TypeScript + Vite production build | PASS |
| ASP.NET Core Release build (.NET SDK 10.0.405, runtime 10.0.16) | PASS, zero warnings/errors |
| API smoke test | PASS, 36 HTTP requests, including cleanup |
| Login / unauthorized / malformed login / token tampering | PASS |
| Role enforcement (viewer read, denied create/update/delete) | PASS |
| CRUD, persisted update, validation and unique constraint | PASS |
| SQLite migrations and seeded account hashes | PASS, 2 migrations, 2 accounts |
| Swagger JSON and protected operation security definition | PASS, title Stockroom API |
| Built frontend served at backend / | PASS |
| UI click-through test | Not executed: headless Chromium missing; vendor download unavailable. Perform manual demo before presentation. |
| GitHub Actions in new repository | Not run: repository not yet created/published. |

The build initially warned about Microsoft.Bcl.Cryptography; upgraded the package to 10.0.16 (patched for GHSA-jhxf-6qff-p2jg), alongside JwtBearer 10.0.16. An initial invalid-login 500 was resolved by using the same class-based validated DTO style as the product API.

Verification is not evidence of readiness for production. Browser UI, token expiry and rate-limit handling should be revisited at live demo/review. See tests/api_smoke.py for a repeatable integration check.

## Demo database artifact (revision 1.1)

- `database/stockroom.db` is an independently constructed, sanitized SQLite artifact using the schema and migration history of the successfully migrated test database.
- Integrity check: OK; two migration records; three fictional products; zero users. No database pages or credential hashes were copied from the runtime test database.
- Repeated all 36 API requests against a disposable copy: PASS. Two accounts were bootstrapped locally; all three demo rows remained after test cleanup. The committed artifact's SHA-256 was unchanged.
