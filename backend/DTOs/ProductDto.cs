using Stockroom.Models;

namespace Stockroom.DTOs;

public sealed record ProductDto(int Id, string Code, string Name, decimal Price, int Stock, bool IsActive)
{
    public static ProductDto From(Product p) =>
        new(p.Id, p.Code, p.Name, p.Price, p.Stock, p.IsActive);
}
