using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Stockroom.Data;

namespace Stockroom.Migrations;

[DbContext(typeof(InventoryDbContext))]
[Migration("20261203000100_InitialCreate")]
public sealed class InitialCreate : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Products",
            columns: table => new
            {
                Id = table.Column<int>(type: "INTEGER", nullable: false)
                    .Annotation("Sqlite:Autoincrement", true),
                Code = table.Column<string>(type: "TEXT", maxLength: 20, nullable: false),
                Name = table.Column<string>(type: "TEXT", maxLength: 100, nullable: false),
                Price = table.Column<decimal>(type: "TEXT", nullable: false),
                Stock = table.Column<int>(type: "INTEGER", nullable: false),
                IsActive = table.Column<bool>(type: "INTEGER", nullable: false)
            },
            constraints: table => table.PrimaryKey("PK_Products", x => x.Id));
        migrationBuilder.CreateIndex("IX_Products_Code", "Products", "Code", unique: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropTable("Products");

    protected override void BuildTargetModel(ModelBuilder modelBuilder) =>
        InventoryDbContextModelSnapshot.BuildInventoryModel(modelBuilder);
}
