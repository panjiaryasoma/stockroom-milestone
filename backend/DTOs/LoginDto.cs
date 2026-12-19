using System.ComponentModel.DataAnnotations;

namespace Stockroom.DTOs;

public sealed class LoginDto
{
    [Required, StringLength(64)]
    public string Username { get; set; } = string.Empty;

    [Required, StringLength(128)]
    public string Password { get; set; } = string.Empty;
}

public sealed record AuthResponseDto(string AccessToken, string Username, string Role);
