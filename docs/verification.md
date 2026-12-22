# Stockroom verification

## Angular CRUD frontend — 2026-12-22

These checks refer to the current Angular application.

| Check | Result |
|---|---|
| Angular 20 production build | PASS |
| Inventory unit tests | PASS, 4/4 |
| ASP.NET Core Release build | PASS, zero warnings/errors |
| API smoke on disposable SQLite copy | PASS (auth, roles, CRUD, validation, duplicate, persistence) |
| ASP.NET direct SPA route (edit) and unknown API route | PASS, HTML for SPA and HTTP 404 for unknown API |
| Real Chromium UI through Angular development proxy | PASS: login, invalid form, create (201), detail (200), edit (204), persisted stock, delete (204), success feedback, Viewer read-only |
| GitHub Actions for Angular implementation | PASS ([run 51064315980](https://github.com/panjiaryasoma/stockroom-milestone/actions/runs/51064315980)) |

The initial UI test found that the success notice was lost during route navigation. The list component now reads and clears the persisted navigation notice; the repeated real-browser CRUD test passed. The demo database is unchanged. Run the optional browser check only against a disposable API: `pip install playwright`, `playwright install chromium`, then `python tests/ui_smoke.py` with both bootstrap-password variables defined. A custom Chromium executable can be selected with `CHROMIUM_PATH`.

## Previous baseline verification — 2026-12-17

Historical check of the earlier application revision; these results do not describe the current frontend. Run against a disposable SQLite database with independently generated admin/viewer passwords. No login credentials, tokens, test databases or generated files are committed.

| Check | Result |
| --- | --- |
| Frontend inventory unit tests | PASS, 4/4 |
| Previous frontend production build | PASS |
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
