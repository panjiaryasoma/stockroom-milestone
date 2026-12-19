using System.ComponentModel.DataAnnotations;

namespace Stockroom.DTOs;

public sealed class CreateProductDto : IValidatableObject
{
    [Required, StringLength(20)]
    public string Code { get; set; } = string.Empty;
    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;
    [Required]
    public decimal? Price { get; set; }
    [Required, Range(0, int.MaxValue)]
    public int? Stock { get; set; }
    public bool IsActive { get; set; } = true;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Price is <= 0)
            yield return new ValidationResult("Price must be greater than zero.", [nameof(Price)]);
        if (string.IsNullOrWhiteSpace(Code) || Code.Any(char.IsControl))
            yield return new ValidationResult("Code must be nonblank and contain no control characters.", [nameof(Code)]);
        if (string.IsNullOrWhiteSpace(Name) || Name.Any(char.IsControl))
            yield return new ValidationResult("Name must be nonblank and contain no control characters.", [nameof(Name)]);
        if (Code is not null && Code.Trim().ToUpperInvariant().Length > 20)
            yield return new ValidationResult("Normalized code is too long.", [nameof(Code)]);
    }
}
