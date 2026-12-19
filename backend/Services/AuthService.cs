using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Stockroom.Data;
using Stockroom.DTOs;
using Stockroom.Models;

namespace Stockroom.Services;

public sealed class AuthService(InventoryDbContext db, IPasswordHasher<User> hasher, SymmetricSecurityKey key)
{
    public const string Issuer = "Stockroom";
    public const string Audience = "Stockroom.Api";
    public const string Admin = "Admin";
    public const string Viewer = "Viewer";

    public async Task<AuthResponseDto?> LoginAsync(LoginDto input, CancellationToken ct)
    {
        var username = input.Username.Trim().ToLowerInvariant();
        var user = await db.Users.SingleOrDefaultAsync(u => u.Username == username, ct);
        if (user is null || !user.IsActive) return null;
        var result = hasher.VerifyHashedPassword(user, user.PasswordHash, input.Password);
        if (result == PasswordVerificationResult.Failed) return null;
        if (result == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = hasher.HashPassword(user, input.Password);
            await db.SaveChangesAsync(ct);
        }

        var now = DateTime.UtcNow;
        var token = new JwtSecurityToken(Issuer, Audience,
            claims:
            [
                new Claim("sub", user.Id.ToString()),
                new Claim("name", user.Username),
                new Claim("role", user.Role),
                new Claim("jti", Guid.NewGuid().ToString()),
                new Claim("iat", EpochTime.GetIntDate(now).ToString(), ClaimValueTypes.Integer64)
            ],
            notBefore: now,
            expires: now.AddMinutes(30),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return new AuthResponseDto(new JwtSecurityTokenHandler().WriteToken(token), user.Username, user.Role);
    }

    public async Task SeedAccountAsync(string username, string role, string? password)
    {
        if (await db.Users.AnyAsync(u => u.Username == username)) return;
        if (string.IsNullOrEmpty(password))
        {
            if (role == Admin)
                throw new InvalidOperationException("Set Stockroom__AdminPassword (at least 12 characters) for first startup.");
            return;
        }
        if (password.Length is < 12 or > 128)
            throw new InvalidOperationException("Bootstrap passwords must contain 12–128 characters.");
        var user = new User { Username = username, Role = role, IsActive = true };
        user.PasswordHash = hasher.HashPassword(user, password);
        db.Users.Add(user);
        await db.SaveChangesAsync();
    }
}
