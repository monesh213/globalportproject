"""Checks a running GlobalPort app end to end: website, API, JWT roles and PostgreSQL."""
import json, sys, time, urllib.request, urllib.error, uuid

BASE = sys.argv[1]
# Pretend to sit behind a hosting proxy, the way a browser would reach it.
PROXY = {"X-Forwarded-Proto": "https", "X-Forwarded-Host": "globalport.example", "Origin": "https://globalport.example"}

def call(path, method="GET", body=None, token=None, data=None, ctype="application/json", expect=200):
    headers = dict(PROXY)
    if token: headers["Authorization"] = "Bearer " + token
    if body is not None: data = json.dumps(body).encode()
    if data is not None: headers["Content-Type"] = ctype
    try:
        with urllib.request.urlopen(urllib.request.Request(BASE + path, data=data, headers=headers, method=method)) as r:
            status, raw = r.status, r.read()
    except urllib.error.HTTPError as e:
        status, raw = e.code, e.read()
    assert status == expect, f"{method} {path}: expected {expect}, got {status} {raw[:300]!r}"
    print("ok", method, path, status)
    try: return json.loads(raw)
    except ValueError: return raw.decode(errors="replace")

# Wait for the server to start and finish loading the demo data.
for _ in range(60):
    try:
        if len(json.load(urllib.request.urlopen(BASE + "/api/public"))["jobs"]) >= 400: break
    except Exception: pass
    time.sleep(2)

page = call("/")
assert 'id="root"' in page, "website is not served"
call("/" + page.split('src="/')[1].split('"')[0])
assert len(call("/api/public")["jobs"]) == 400, "demo jobs missing"
call("/api/admin/dashboard", expect=401)

who = lambda email, pw: call("/api/auth/login", "POST", {"email": email, "password": pw})["token"]
owner = who("owner@example.com", "ci-only-admin-password")
call("/api/admin/dashboard", token=owner)
hr = who("hr@kaveritech.example", "ci-only-demo-password")
call("/api/admin/dashboard", token=hr, expect=403)

cand = call("/api/auth/register", "POST", {"name": "Smoke", "email": "smoke@example.com", "password": "password1", "role": "candidate"})["token"]
boundary = uuid.uuid4().hex
upload = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"r.txt\"\r\nContent-Type: text/plain\r\n\r\n"
          f"Java Spring Boot PostgreSQL REST API developer\r\n--{boundary}--\r\n").encode()
file = call("/api/files", "POST", token=cand, data=upload, ctype="multipart/form-data; boundary=" + boundary)
call("/api/me/profile", "PUT", {"skills": ["Java", "Spring Boot", "PostgreSQL", "REST API"],
     "resume": {"name": "r.txt", "text": "Java Spring Boot PostgreSQL REST API developer, backend services", "file": file}}, token=cand)

job = next(j for j in call("/api/recruiter/dashboard", token=hr)["jobs"] if j["title"] == "Java Developer")
call("/api/candidate/applications/" + job["id"], "POST", token=cand)
mine = call("/api/candidate/applications", token=cand)
assert mine[0]["status"] == "shortlisted" and mine[0]["auto"], mine
application = call("/api/recruiter/dashboard", token=hr)["applicants"][0]
call(f"/api/files/{file['id']}", token=hr)
call(f"/api/recruiter/applications/{application['id']}", "PUT",
     {"status": "interview", "interview": {"date": "2027-01-12", "time": "10:30", "type": "Video", "confirmed": True}}, token=hr)
assert call("/api/candidate/applications", token=cand)[0]["interview"]["date"] == "2027-01-12"
print("SMOKE TEST PASSED")
