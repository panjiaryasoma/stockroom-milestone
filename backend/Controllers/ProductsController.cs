using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Stockroom.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Stockroom.Data;
using Stockroom.DTOs;
using Stockroom.Models;

namespace Stockroom.Controllers;

[ApiController]
[Route("api/products")]
[Authorize(Roles = AuthService.Admin + "," + AuthService.Viewer)]
public sealed class ProductsController(InventoryDbContext db) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(ProductDto[]), 200)]
    public async Task<ActionResult<IEnumerable<ProductDto>>> GetAll(CancellationToken ct)
    {
        var products = await db.Products.AsNoTracking().OrderBy(p => p.Id).ToListAsync(ct);
        return Ok(products.Select(ProductDto.From));
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(ProductDto), 200)]
    [ProducesResponseType(typeof(ProblemDetails), 404)]
    public async Task<ActionResult<ProductDto>> GetById(int id, CancellationToken ct)
    {
        var product = await db.Products.AsNoTracking().SingleOrDefaultAsync(p => p.Id == id, ct);
        if (product is null) return Missing();
        return Ok(ProductDto.From(product));
    }

    [HttpPost]
    [Authorize(Roles = AuthService.Admin)]
    [ProducesResponseType(typeof(ProductDto), 201)]
    [ProducesResponseType(typeof(ValidationProblemDetails), 400)]
    [ProducesResponseType(typeof(ProblemDetails), 409)]
    public async Task<ActionResult<ProductDto>> Create(CreateProductDto input, CancellationToken ct)
    {
        var product = new Product();
        Apply(product, input);
        db.Products.Add(product);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (IsDuplicate(ex)) { return Duplicate(); }
        return CreatedAtAction(nameof(GetById), new { id = product.Id }, ProductDto.From(product));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = AuthService.Admin)]
    [ProducesResponseType(204)]
    [ProducesResponseType(typeof(ValidationProblemDetails), 400)]
    [ProducesResponseType(typeof(ProblemDetails), 404)]
    [ProducesResponseType(typeof(ProblemDetails), 409)]
    public async Task<IActionResult> Update(int id, CreateProductDto input, CancellationToken ct)
    {
        var product = await db.Products.FindAsync([id], ct);
        if (product is null) return Missing();
        Apply(product, input);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { return Missing(); }
        catch (DbUpdateException ex) when (IsDuplicate(ex)) { return Duplicate(); }
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = AuthService.Admin)]
    [ProducesResponseType(204)]
    [ProducesResponseType(typeof(ProblemDetails), 404)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var product = await db.Products.FindAsync([id], ct);
        if (product is null) return Missing();
        db.Products.Remove(product);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { return Missing(); }
        return NoContent();
    }

    private static void Apply(Product product, CreateProductDto input)
    {
        product.Code = input.Code.Trim().ToUpperInvariant();
        product.Name = input.Name.Trim();
        product.Price = input.Price!.Value;
        product.Stock = input.Stock!.Value;
        product.IsActive = input.IsActive;
    }

    private static bool IsDuplicate(DbUpdateException ex) =>
        ex.InnerException is SqliteException { SqliteExtendedErrorCode: 2067 };

    private ObjectResult Missing() => Problem(statusCode: 404, title: "Product not found.");
    private ObjectResult Duplicate() => Problem(statusCode: 409, title: "Product code already exists.");
}
