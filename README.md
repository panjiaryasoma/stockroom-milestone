# Stockroom — Full-Stack Milestone

Inventory management workspace for small shops. Manage products, track stock, search/filter/sort, and export the visible inventory. This team milestone is derived from the original [Stockroom UTS baseline](https://github.com/panjiaryasoma/stockroom/tree/6fa67e0e4e4be509344ac9ad29e420b4280e763a) without modifying that grading repository.

## Stack

Angular 20 + TypeScript, Angular CLI, ASP.NET Core (.NET 10), Entity Framework Core, SQLite, JWT bearer authentication and Swagger/OpenAPI. Backend project: `Stockroom.Api`.

## Run locally

Prerequisites: patched .NET 10 SDK (runtime 10.0.16 or newer), Node.js 22 (22.12+) or newer, npm, Python 3 (optional API smoke test).

For the preloaded demonstration, first follow the database copy instructions below. In PowerShell 7+, set local bootstrap passwords (choose unique 12–128 character values; no default password):

```powershell
$env:Stockroom__AdminPassword = Read-Host -MaskInput "Choose admin password"
$env:Stockroom__ViewerPassword = Read-Host -MaskInput "Choose viewer password"
dotnet run --project backend/Stockroom.Api.csproj
```

In Bash:

```sh
read -rsp "Choose admin password: " Stockroom__AdminPassword; echo
export Stockroom__AdminPassword
read -rsp "Choose viewer password: " Stockroom__ViewerPassword; echo
export Stockroom__ViewerPassword
dotnet run --project backend/Stockroom.Api.csproj
```

The Development launch profile binds localhost:5080, enables Swagger at http://localhost:5080/swagger/index.html, runs both EF Core migrations and seeds `admin` (required on first start) and `viewer` (optional). Passwords are hashed before being stored. Environment passwords do not overwrite existing accounts; use a fresh disposable database for a new demo. Do not delete a database containing real data.

In a second terminal:

```sh
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. Angular CLI proxies API requests to port 5080. Use the configured username (`admin` or `viewer`) and your chosen password.

For a single-process local demo, build with `npm run build` and copy `frontend/dist` contents into `backend/wwwroot` before running the backend.

## Database and access

The public repository includes [database/stockroom.db](database/stockroom.db): a valid SQLite database containing both migrations, the `Products` and `Users` tables, three fictional product rows, and no user records or password hashes. Inspect it with DB Browser for SQLite if desired.

To run the demo with these records, copy the submitted database to the ignored runtime location **before first startup**:

PowerShell:
```powershell
if (-not (Test-Path backend/stockroom.db)) { Copy-Item database/stockroom.db backend/stockroom.db }
```
Bash:
```sh
test -e backend/stockroom.db || cp database/stockroom.db backend/stockroom.db
```

Then set the bootstrap passwords and start the API as described above. If the copy is skipped, EF Core creates an empty local database. Override location with `ConnectionStrings__Inventory`. Never run the API directly against the tracked demo file or commit a runtime database containing credentials. `Product.Code` and `User.Username` each have unique indexes. Products and users are independent entities.

| Role | Access |
| --- | --- |
| Guest | Login only |
| Viewer | Read, search, filter, sort, export |
| Admin | All viewer features plus create, update and delete |

The login API issues a 30-minute signed JWT. Use `Authorization: Bearer <token>` for protected endpoints. The UI holds it only in memory; refresh/logout/401 require re-login. Swagger: call login, copy `accessToken`, click **Authorize**, enter the token (without the word Bearer). Missing/invalid/expired tokens return 401; a viewer's write returns 403.

Development uses a random ephemeral signing key that changes on restart; configuration `Stockroom__SigningKey` may hold a base64-encoded random key (minimum 32 decoded bytes). Outside Development that setting is required. Never commit or display the key, password or JWT in slides or screenshots.

## API contract

| Method | Endpoint | Access | Status |
| --- | --- | --- | --- |
| POST | /api/auth/login | Guest | 200 / 400 / 401 / 429 |
| GET | /api/products | Admin, Viewer | 200 / 401 / 403 |
| GET | /api/products/{id} | Admin, Viewer | 200 / 401 / 403 / 404 |
| POST | /api/products | Admin | 201 / 400 / 401 / 403 / 409 |
| PUT | /api/products/{id} | Admin | 204 / 400 / 401 / 403 / 404 / 409 |
| DELETE | /api/products/{id} | Admin | 204 / 401 / 403 / 404 |

Login request: `{"username":"admin","password":"<your-local-password>"}`. Response: `{"accessToken":"<JWT>","username":"admin","role":"Admin"}`.

Product request:

```json
{"code":"PRD-001","name":"Keyboard Mechanical","price":750000,"stock":12,"isActive":true}
```

Codes are trimmed and normalized to uppercase; names trimmed; price positive, stock a nonnegative integer. The database enforces unique product codes. Unexpected exceptions return a generic 500 and trace ID without internal details. Login attempts are rate-limited. Stock bands: 0 empty, 1–4 low, 5+ available. Inventory value counts listed price × units, including inactive products; it is not profit.

## Architecture and diagrams

Browser → Angular HttpClient / dev-server proxy → ASP.NET Core middleware (JWT validation and role policy) → Controllers → EF Core → SQLite. Public login verifies the password hash, issues a token, and the protected ProductsController enforces roles. See [architecture and diagrams](docs/diagrams.md), [discovery PRD](docs/discovery-prd.md), and [milestone PRD](docs/milestone-prd.md).

## Verification

- Frontend: `cd frontend && npm test && npm run build`.
- Backend: `dotnet build backend/Stockroom.Api.csproj -c Release`.
- API: run backend against a **disposable** database and execute `python tests/api_smoke.py` in a terminal with the same bootstrap-password environment variables.
- CI: GitHub Actions runs both builds and API smoke tests; [test plan](docs/testing.md), [local verification results](docs/verification.md).
- Live demo: login with a wrong password, log in as admin, create/update/read/delete a product, show validation, and log in as viewer to demonstrate read-only access. Use Swagger to prove 401 and 403; redact all passwords and tokens.

## Known issues and next milestone

Local course prototype, not a production identity or inventory platform. No registration/password reset, token revocation, external IdP, account administration, audit history, purchasing or stock-movement transactions. A valid JWT remains valid until expiry unless the key is rotated. Demo accounts are seeded from environment variables; do not expose the dev API publicly. For production use an established identity provider, HTTPS, secret management and a durable deployment configuration. The frontend was migrated to Angular for the individual CRUD assignment; the original UTS repo remains untouched. For UAS prioritize account lifecycle, audit history and stock transactions only if required.

## Individual assignment: Angular CRUD frontend

Angular routes: `/login`, `/products`, `/products/new`, `/products/:id`, `/products/:id/edit`. Angular HttpClient uses a relative `/api` base with a dev-server proxy, avoiding cross-origin requests. All writes go to the existing ASP.NET Core API; no mock or browser-local product storage. Reactive Forms validate input before submission; detail/edit use GET by ID. Admin can write; Viewer can only read. Reloading requires login again because the JWT is stored in memory. See [migration scope](docs/angular-migration.md).
