using System.Security.Cryptography;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Stockroom.Models;
using Stockroom.Services;
using Microsoft.EntityFrameworkCore;
using Stockroom.Data;
using Stockroom.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "Stockroom API", Version = "v1", Description = "Inventory management and role-based access." });
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT",
        Description = "Authenticate via POST /api/auth/login, then enter the access token."
    });
    options.OperationFilter<SwaggerAuthorizationFilter>();
});

var signingKey = builder.Configuration["Stockroom:SigningKey"];
// ponytail: ephemeral key for local development; supply a persistent random key and external identity provider before production.
var keyBytes = string.IsNullOrWhiteSpace(signingKey) && builder.Environment.IsDevelopment()
    ? RandomNumberGenerator.GetBytes(32)
    : Convert.FromBase64String(signingKey ?? throw new InvalidOperationException("Stockroom__SigningKey is required outside development."));
if (keyBytes.Length < 32) throw new InvalidOperationException("Stockroom__SigningKey must decode to at least 32 random bytes.");
var key = new SymmetricSecurityKey(keyBytes);
builder.Services.AddSingleton(key);
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
{
    options.MapInboundClaims = false;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidIssuer = AuthService.Issuer,
        ValidateAudience = true, ValidAudience = AuthService.Audience,
        ValidateLifetime = true, RequireExpirationTime = true,
        ValidateIssuerSigningKey = true, IssuerSigningKey = key,
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
        ClockSkew = TimeSpan.Zero, NameClaimType = "name", RoleClaimType = "role"
    };
});
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = 429;
    options.AddPolicy("login", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "local",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
builder.Services.AddProblemDetails(options =>
{
    options.CustomizeProblemDetails = context =>
        context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier;
});
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddDbContext<InventoryDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Inventory")
        ?? throw new InvalidOperationException("Inventory connection is missing.")));

var app = builder.Build();
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "no-referrer";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    if (context.Request.Path.StartsWithSegments("/api"))
        context.Response.Headers["Cache-Control"] = "no-store";
    await next(context);
});
app.UseExceptionHandler();
app.UseStatusCodePages();
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.DocumentTitle = "Stockroom API Documentation";
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "Stockroom API v1");
    });
}
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapFallbackToFile("/login", "index.html");
app.MapFallbackToFile("/products/{*path:nonfile}", "index.html");
await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<InventoryDbContext>();
    await db.Database.MigrateAsync();
    var auth = scope.ServiceProvider.GetRequiredService<AuthService>();
    await auth.SeedAccountAsync("admin", AuthService.Admin, builder.Configuration["Stockroom:AdminPassword"]);
    await auth.SeedAccountAsync("viewer", AuthService.Viewer, builder.Configuration["Stockroom:ViewerPassword"]);
}
await app.RunAsync();

public partial class Program { }
