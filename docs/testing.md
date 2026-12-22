# Test plan

Use a fresh local database with both seeded accounts and the Swagger page (http://localhost:5080/swagger/index.html). Capture screenshots from real executions. The individual CRUD evidence report is a separate submission artifact, not a tracked application file.

| Case | Request | Expected |
| --- | --- | --- |
| A01 | POST login, wrong password | 401 |
| A02 | POST login, valid administrator | 200 and Admin token |
| A03 | POST login, valid viewer | 200 and Viewer token |
| A04 | GET /api/products, missing or invalid token | 401 |
| A05 | GET /api/products with Viewer token | 200 |
| A06 | POST/PUT/DELETE with Viewer token | 403 |
| TC01 | GET /api/products with Admin token | 200 |
| TC02 | POST valid product | 201, Location points to GET by id |
| TC03 | GET created id | 200, correct data |
| TC04 | PUT existing id | 204, updated data on GET |
| TC05 | POST duplicate code (also lowercase) | 409 |
| TC06 | POST empty code/name, overlength, price <=0, negative stock | 400 |
| TC07 | PUT duplicate code | 409 |
| TC08 | DELETE existing id | 204 |
| TC09 | GET/PUT/DELETE deleted id | 404 |
| TC10 | Unexpected server exception | 500, safe ProblemDetails, trace ID (design review; controlled fault injection not implemented) |
| TC11 | Search + stock/status filters + sorting | matching rows, both directions |
| TC12 | CSV export | same visible sorted records, formulas neutralized |
| TC13 | Mobile layout | usable controls, table scrolls horizontally |

Automated: `npm test` in frontend; `python tests/api_smoke.py` against a disposable running API. CI runs build, migrations, smoke tests and frontend unit tests. This is not a claim of a successful run until Actions reports success.

For the individual CRUD submission, redact credentials and JWTs. Include the repository link, actual list/form/CRUD screenshots, HTTP request evidence, run instructions and the individual exit ticket. Do not use invented screenshots or claim a test was run when it was not.

## Angular CRUD frontend (22 December 2026)
Open `/products` after login, `/products/new` to create, `/products/:id` for detail, and `/products/:id/edit` to update. Verify required inputs, price ≥ 1, integer nonnegative stock, and loading/empty/error/success feedback. Cancel a delete, then confirm it; inspect the browser Network tab for POST 201, GET 200, PUT 204 and DELETE 204. Reload and log in again to prove persisted data. The browser check in `tests/ui_smoke.py` exercises these API-backed flows on a disposable database. It is optional (Python Playwright + Chromium).
