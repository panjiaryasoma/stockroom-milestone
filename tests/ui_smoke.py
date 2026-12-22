"""Optional real-browser check: run the API and Angular dev server first."""
import os
import uuid
from playwright.sync_api import sync_playwright, expect

base = os.getenv("STOCKROOM_WEB_URL", "http://localhost:5173")
password = os.environ["Stockroom__AdminPassword"]
viewer_password = os.environ.get("Stockroom__ViewerPassword")
code = "UI-" + uuid.uuid4().hex[:10]

with sync_playwright() as playwright:
    chrome = os.getenv("CHROMIUM_PATH")
    browser = playwright.chromium.launch(executable_path=chrome, headless=True)
    page = browser.new_page(viewport={"width": 1440, "height": 1000})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())

    def login(username, secret):
        page.get_by_label("Username").fill(username)
        page.get_by_label("Password").fill(secret)
        page.get_by_role("button", name="Masuk", exact=True).click()
        expect(page.get_by_role("heading", name="Inventori", exact=True)).to_be_visible()

    page.goto(base + "/products")
    expect(page).to_have_url(base + "/login")
    login("admin", password)
    expect(page.get_by_role("heading", name="Daftar produk")).to_be_visible()
    page.get_by_role("link", name="+ Tambah produk").click()
    expect(page).to_have_url(base + "/products/new")
    page.get_by_role("button", name="Simpan produk").click()
    expect(page.get_by_text("Harga minimal Rp1.")).to_be_visible()
    page.get_by_label("Kode produk").fill(code)
    page.get_by_label("Nama produk").fill("UI Smoke Product")
    page.get_by_label("Harga (Rp)").fill("12000")
    page.get_by_label("Jumlah stok").fill("7")
    with page.expect_response(lambda r: r.request.method == "POST" and r.url.endswith("/api/products")) as response:
        page.get_by_role("button", name="Simpan produk").click()
    assert response.value.status == 201
    expect(page.get_by_role("status")).to_contain_text("berhasil ditambahkan")
    row = page.get_by_role("row").filter(has_text=code)
    expect(row).to_be_visible()
    with page.expect_response(lambda r: r.request.method == "GET" and "/api/products/" in r.url) as response:
        row.get_by_role("link", name="Detail").click()
    assert response.value.status == 200
    expect(page.get_by_role("heading", name="UI Smoke Product")).to_be_visible()
    page.get_by_role("link", name="Edit produk").click()
    expect(page.get_by_label("Jumlah stok")).to_have_value("7")
    page.get_by_label("Jumlah stok").fill("9")
    with page.expect_response(lambda r: r.request.method == "PUT" and "/api/products/" in r.url) as response:
        page.get_by_role("button", name="Simpan produk").click()
    assert response.value.status == 204
    expect(page.get_by_role("status")).to_contain_text("berhasil diperbarui")
    expect(row).to_be_visible()
    row.get_by_role("link", name="Detail").click()
    expect(page.get_by_text("9 unit", exact=True)).to_be_visible()
    with page.expect_response(lambda r: r.request.method == "DELETE" and "/api/products/" in r.url) as response:
        page.get_by_role("button", name="Hapus produk").click()
    assert response.value.status == 204
    expect(page.get_by_role("status")).to_contain_text("berhasil dihapus")
    expect(row).to_have_count(0)
    if viewer_password:
        page.get_by_role("button", name="Keluar").click()
        login("viewer", viewer_password)
        expect(page.get_by_role("link", name="+ Tambah produk")).to_have_count(0)
        page.goto(base + "/products/new")
        expect(page).to_have_url(base + "/login")  # reload loses in-memory JWT
        login("viewer", viewer_password)
        expect(page.get_by_role("button", name="Hapus")).to_have_count(0)
    assert not errors, errors
    browser.close()
print("PASS: browser login, validation, API-backed create/detail/update/delete, viewer")
