"""Run against a disposable Stockroom instance. Never point at real inventory."""
import json, os, urllib.request, urllib.error, uuid

BASE = os.environ.get("STOCKROOM_TEST_URL", "http://localhost:5080")
def request(method, path, data=None, expected=200, token=None):
    body = None if data is None else json.dumps(data).encode()
    req = urllib.request.Request(BASE + path, data=body, method=method,
        headers={"Content-Type": "application/json", "Accept": "application/json, application/problem+json", **({"Authorization": "Bearer " + token} if token else {})})
    try:
        res = urllib.request.urlopen(req, timeout=10)
    except urllib.error.HTTPError as e:
        res = e
    with res:
        raw = res.read()
        assert res.status == expected, (method, path, res.status, expected, raw if path != "/api/auth/login" else "<redacted>")
        print(method, path, res.status, flush=True)
        return json.loads(raw) if raw else None, dict(res.headers)

def main():
    # Login, 401, 403, then the previous CRUD contract.
    admin_password = os.environ["Stockroom__AdminPassword"]
    viewer_password = os.environ["Stockroom__ViewerPassword"]
    request("GET", "/api/products", expected=401)
    request("GET", "/api/products", expected=401, token="invalid")
    request("POST", "/api/auth/login", {"username":"admin","password":"wrong-password"}, 401)
    request("POST", "/api/auth/login", {"username":"admin"}, 400)
    admin, _ = request("POST", "/api/auth/login", {"username":"admin","password":admin_password})
    viewer, _ = request("POST", "/api/auth/login", {"username":"viewer","password":viewer_password})
    assert admin["role"] == "Admin" and viewer["role"] == "Viewer"
    assert admin["accessToken"] and viewer["accessToken"]
    parts = admin["accessToken"].split(".")
    parts[2] = ("A" if parts[2][0] != "A" else "B") + parts[2][1:]
    request("GET", "/api/products", expected=401, token=".".join(parts))
    request("GET", "/api/products", token=viewer["accessToken"])
    request("POST", "/api/products", {"code":"DENIED","name":"Denied","price":1,"stock":1}, 403, viewer["accessToken"])
    request("PUT", "/api/products/0", {"code":"DENIED","name":"Denied","price":1,"stock":1}, 403, viewer["accessToken"])
    request("DELETE", "/api/products/0", expected=403, token=viewer["accessToken"])

    def authorized(method, path, data=None, expected=200):
        return request(method, path, data, expected, admin["accessToken"])

    prefix = "T-" + uuid.uuid4().hex[:10]
    payload = dict(code=prefix, name="Keyboard Mechanical", price=750000, stock=12, isActive=True)
    created = []
    try:
        authorized("GET", "/api/products")
        p, headers = authorized("POST", "/api/products", payload, 201)
        pid = p["id"]
        created.append(pid)
        assert headers.get("Location", headers.get("location", "")).endswith("/api/products/" + str(pid))
        path = f"/api/products/{pid}"
        fetched, _ = authorized("GET", path)
        assert fetched["price"] == payload["price"] and fetched["stock"] == 12
        authorized("POST", "/api/products", dict(payload, code=prefix.lower()), 409)
        for invalid in [dict(payload, code=""),dict(payload, code="X"*21),dict(payload,name=" "*5),
                        dict(payload,name="X"*101),dict(payload,price=0),dict(payload,price=-1),dict(payload,stock=-1),
                        dict(payload,stock=1.5),{k:v for k,v in payload.items() if k!="price"},
                        {k:v for k,v in payload.items() if k!="stock"}]:
            err,_ = authorized("POST", "/api/products", invalid, 400)
            assert err.get("errors")
        p2,_ = authorized("POST", "/api/products", dict(payload,code=prefix+"B"), 201)
        created.append(p2["id"])
        authorized("PUT", path, dict(payload,code=prefix+"B"), 409)
        authorized("PUT", path, dict(payload,stock=-3), 400)
        authorized("PUT", path, dict(payload,stock=5,isActive=False), 204)
        updated,_ = authorized("GET", path)
        assert updated["stock"] == 5 and updated["isActive"] is False
        rows,_ = authorized("GET", "/api/products")
        assert any(row["id"] == pid for row in rows)
        authorized("DELETE", path, expected=204)
        created.remove(pid)
        for method in ["GET","PUT","DELETE"]:
            err,_ = authorized(method,path,payload if method=="PUT" else None,404)
            assert err["status"] == 404
        print("All CRUD, validation and conflict assertions passed.")
    finally:
        for pid in created:
            authorized("DELETE", f"/api/products/{pid}", expected=204)

if __name__ == "__main__":
    main()
