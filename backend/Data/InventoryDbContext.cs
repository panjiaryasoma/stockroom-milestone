using Microsoft.EntityFrameworkCore;
using Stockroom.Models;

namespace Stockroom.Data;

public sealed class InventoryDbContext(DbContextOptions<InventoryDbContext> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        var product = modelBuilder.Entity<Product>();
        product.ToTable("Products");
        product.HasKey(p => p.Id);
        product.Property(p => p.Code).IsRequired().HasMaxLength(20);
        product.Property(p => p.Name).IsRequired().HasMaxLength(100);
        product.HasIndex(p => p.Code).IsUnique();

        var user = modelBuilder.Entity<User>();
        user.ToTable("Users");
        user.HasKey(u => u.Id);
        user.Property(u => u.Username).IsRequired().HasMaxLength(64);
        user.Property(u => u.PasswordHash).IsRequired();
        user.Property(u => u.Role).IsRequired().HasMaxLength(16);
        user.HasIndex(u => u.Username).IsUnique();
    }
}
