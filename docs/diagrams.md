# Stockroom milestone — diagrams

Mermaid definitions for the milestone source. The application is a local academic prototype. The Users table has no foreign key to Products because both are independent in this implementation.

## System architecture

```mermaid
flowchart LR
    U([User]) --> UI
    subgraph FE["Presentation · Angular / TypeScript"]
        UI["Angular Router · login / list / detail / create / edit"]
        FORM["Reactive Forms · validation"]
        API["HttpClient · ProductService / AuthService · in-memory JWT"]
        UI <--> FORM
        UI <--> API
        FORM --> API
    end
    subgraph BE["Application · ASP.NET Core Web API"]
        MW["Middleware · rate limiter · JWT validation · role authorization"]
        AC["AuthController"]
        AS["AuthService · PasswordHasher · signed JWT"]
        PC["ProductsController · DTO validation"]
        ERR["GlobalExceptionHandler"]
        CFG["Program.cs · configuration · DI"]
        MW --> AC --> AS
        MW --> PC
        MW --> ERR
        CFG -.-> MW
    end
    subgraph DATA["Data · EF Core / SQLite"]
        CTX["InventoryDbContext"]
        MIG["EF Core migrations"]
        DB[("stockroom.db · Products / Users")]
        CTX <-->|SQL| DB
        MIG --> DB
    end
    SW["Swagger UI · Bearer authorization"] <--> MW
    API <-->|REST JSON via Angular proxy| MW
    AS <--> CTX
    PC <--> CTX
    CFG -.-> MIG
```

## Entity relationship diagram (SQLite)

```mermaid
erDiagram
    PRODUCTS {
        INTEGER Id PK
        TEXT Code UK "Required, max 20"
        TEXT Name "Required, max 100"
        TEXT Price "Decimal mapping"
        INTEGER Stock "Nonnegative API validation"
        INTEGER IsActive "Boolean 0 or 1"
    }
    USERS {
        INTEGER Id PK
        TEXT Username UK "Required, max 64"
        TEXT PasswordHash "Required"
        TEXT Role "Admin or Viewer, max 16"
        INTEGER IsActive "Boolean 0 or 1"
    }
```

## Sequence — authentication and authorized read

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Angular UI
    participant MW as ASP.NET middleware
    participant AC as AuthController
    participant AS as AuthService
    participant PC as ProductsController
    participant EF as InventoryDbContext
    participant DB as SQLite

    U->>FE: Enter username/password
    FE->>MW: POST /api/auth/login
    MW->>AC: Rate limited, anonymous login
    AC->>AS: LoginAsync
    AS->>EF: Find active user
    EF->>DB: SELECT Users
    DB-->>EF: User row or none
    EF-->>AS: User or null
    AS->>AS: Verify password hash
    alt Valid credentials
        AS->>AS: Sign JWT, expires in 30 minutes
        AS-->>AC: AuthResponseDto
        AC-->>FE: 200 + token and role
        FE->>MW: GET /api/products + Bearer
        MW->>MW: Verify token and role
        alt Authorized
            MW->>PC: GetAll
            PC->>EF: Query products
            EF->>DB: SELECT Products
            DB-->>EF: Rows
            EF-->>PC: Products
            PC-->>FE: 200 JSON
            FE-->>U: Show dashboard
        else Invalid token
            MW-->>FE: 401
            FE-->>U: Sign in again
        else Forbidden role
            MW-->>FE: 403
        end
    else Invalid credentials
        AS-->>AC: null
        AC-->>FE: 401
        FE-->>U: Show login error
    end
```

## Class diagram

```mermaid
classDiagram
    direction TB
    class ControllerBase
    class ProductsController {
        +GetAll()
        +GetById(id)
        +Create(input)
        +Update(id,input)
        +Delete(id)
    }
    class AuthController {
        +Login(input)
    }
    class AuthService {
        +LoginAsync(input)
        +SeedAccountAsync(username,role,password)
    }
    class User {
        +int Id
        +string Username
        +string PasswordHash
        +string Role
        +bool IsActive
    }
    class Product {
        +int Id
        +string Code
        +string Name
        +decimal Price
        +int Stock
        +bool IsActive
    }
    class InventoryDbContext {
        +DbSet Products
        +DbSet Users
        #OnModelCreating()
        +SaveChangesAsync()
    }
    class LoginDto {
        +string Username
        +string Password
    }
    class AuthResponseDto {
        +string AccessToken
        +string Username
        +string Role
    }
    class CreateProductDto {
        +string Code
        +string Name
        +decimal Price
        +int Stock
        +bool IsActive
        +Validate()
    }
    class ProductDto {
        +From(product)
    }
    class PasswordHasher
    class JwtBearerAuthentication
    class GlobalExceptionHandler
    ControllerBase <|-- ProductsController
    ControllerBase <|-- AuthController
    ProductsController --> InventoryDbContext
    ProductsController ..> CreateProductDto
    ProductsController ..> ProductDto
    ProductDto ..> Product
    InventoryDbContext --> Product
    InventoryDbContext --> User
    AuthController --> AuthService
    AuthController ..> LoginDto
    AuthController ..> AuthResponseDto
    AuthService --> InventoryDbContext
    AuthService --> PasswordHasher
    JwtBearerAuthentication ..> ProductsController : protects
    GlobalExceptionHandler ..> ProductsController
    GlobalExceptionHandler ..> AuthController
```

## Use case (flowchart representation)

```mermaid
flowchart LR
    Guest["Guest"]
    Viewer["Viewer"]
    Admin["Admin"]
    subgraph S["Stockroom"]
        L([Login])
        O([Logout])
        R([Read inventory and dashboard])
        F([Search / filter / sort])
        E([Export CSV])
        C([Create product])
        U([Update product])
        D([Delete product])
        A([Authenticate / authorize])
        V([Validate input])
    end
    Guest --> L
    Viewer --> R & F & E & O
    Admin --> R & F & E & O & C & U & D
    R -.-> A
    C -.-> A & V
    U -.-> A & V
    D -.-> A
```

## Main system flowchart

```mermaid
flowchart TD
    S([Open Stockroom]) --> L[Login screen]
    L --> I[Enter username and password]
    I --> P[POST /api/auth/login]
    P --> A{Success?}
    A -->|No| E[Show login error] --> L
    A -->|Yes| T[Store JWT in memory]
    T --> Q[GET /api/products]
    Q --> R{Response}
    R -->|401| L
    R -->|Other failure| Err[Show error and retry] --> Q
    R -->|200| D[Render dashboard]
    D --> Role{Role}
    Role -->|Viewer| V[Read, search, filter, sort, export]
    Role -->|Admin| M[Read and update inventory]
    M --> API[Send authenticated CRUD request]
    API --> Result{Response}
    Result -->|Success| Q
    Result -->|401| L
    Result -->|Other failure| D
    V --> D
    D -->|Logout or browser reload| Clear[Discard in-memory token]
    Clear --> L
```

## Product creation flowchart

```mermaid
flowchart TD
    S([Admin opens form]) --> I[Enter product data]
    I --> V{Frontend validation}
    V -->|Invalid| I
    V -->|Valid| P[POST /api/products with JWT]
    P --> A{Valid token?}
    A -->|No| U[401 · re-login]
    A -->|Yes| R{Admin role?}
    R -->|No| F[403 Forbidden]
    R -->|Yes| B{DTO validation passed?}
    B -->|No| BR[400 Bad Request]
    B -->|Yes| Save[EF Core SaveChangesAsync]
    Save --> DB[(SQLite Products unique Code)]
    DB --> Res{Database result}
    Res -->|Duplicate| Conflict[409 Conflict]
    Res -->|Unexpected exception| Fail[500 ProblemDetails]
    Res -->|Saved| OK[201 Created]
    BR --> Show[Display error]
    Conflict --> Show
    Fail --> Show
    Show --> I
    OK --> Refresh[Refresh product list]
    Refresh --> End([Done])
```
