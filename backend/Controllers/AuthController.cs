using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Stockroom.DTOs;
using Stockroom.Services;

namespace Stockroom.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(AuthService auth) : ControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    [ProducesResponseType(typeof(AuthResponseDto), 200)]
    [ProducesResponseType(typeof(ProblemDetails), 401)]
    [ProducesResponseType(429)]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto input, CancellationToken ct)
    {
        var response = await auth.LoginAsync(input, ct);
        if (response is null) return Problem(statusCode: 401, title: "Invalid username or password.");
        return Ok(response);
    }
}
