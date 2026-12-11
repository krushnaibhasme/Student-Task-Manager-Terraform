import urllib.request
import json

BASE_URL = 'https://student-task-manager-prod.krushnaibhasme18.workers.dev'
HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    'Content-Type': 'application/json'
}

def make_request(path, method='GET', data=None):
    url = BASE_URL + path
    body = json.dumps(data).encode('utf-8') if data else None
    req = urllib.request.Request(url, data=body, headers=HEADERS, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())

print("=================================================================")
print("  LIVE CRUD & EDGE API VERIFICATION TEST SUITE")
print("  Target:", BASE_URL)
print("=================================================================")

# 1. Health Check
print("\n[TEST 1] GET /api/health")
status, res = make_request('/api/health')
print(f"Status: {status}")
print("Response:", json.dumps(res, indent=2))
assert status == 200
assert res.get('kvConnected') is True

# 2. Create Task (FR1)
print("\n[TEST 2] POST /api/tasks (Create Task)")
task_data = {
    "title": "Prepare Final Year Project Presentation",
    "course": "CS 401 - Cloud Computing & IaC",
    "category": "Project",
    "dueDate": "2026-11-25T14:00:00.000Z",
    "priority": "High",
    "status": "Pending",
    "tags": ["cloud", "terraform", "iac"],
    "description": "Prepare slides and architecture demo for the viva evaluation."
}
status, res = make_request('/api/tasks', method='POST', data=task_data)
print(f"Status: {status}")
print("Created Task ID:", res.get("task", {}).get("id"))
assert status == 201
task_id = res["task"]["id"]

# 3. Read Single Task (FR2)
print(f"\n[TEST 3] GET /api/tasks/{task_id} (Read Task)")
status, res = make_request(f'/api/tasks/{task_id}')
print(f"Status: {status}")
print("Fetched Task Title:", res.get("task", {}).get("title"))
print("Current Status:", res.get("task", {}).get("status"))
assert status == 200
assert res["task"]["title"] == task_data["title"]

# 4. Update Task Status (FR3)
print(f"\n[TEST 4] PATCH /api/tasks/{task_id}/status (Update Status)")
status, res = make_request(f'/api/tasks/{task_id}/status', method='PATCH', data={"status": "Completed"})
print(f"Status: {status}")
print("New Status:", res.get("task", {}).get("status"))
assert status == 200
assert res["task"]["status"] == "Completed"

# 5. List All Tasks (FR2)
print("\n[TEST 5] GET /api/tasks (List All Tasks)")
status, res = make_request('/api/tasks')
print(f"Status: {status}")
print(f"Total Tasks stored in KV: {res.get('count')}")
assert status == 200
assert any(t["id"] == task_id for t in res.get("tasks", []))

# 6. Delete Task (FR4)
print(f"\n[TEST 6] DELETE /api/tasks/{task_id} (Delete Task)")
status, res = make_request(f'/api/tasks/{task_id}', method='DELETE')
print(f"Status: {status}")
print("Message:", res.get("message"))
assert status == 200

# 7. Verify Task Removed
print(f"\n[TEST 7] GET /api/tasks/{task_id} (Verify 404 after Deletion)")
status, res = make_request(f'/api/tasks/{task_id}')
print(f"Status: {status}")
print("Error Code:", res.get("error"))
assert status == 404

print("\n=================================================================")
print("  ALL LIVE TESTS PASSED! 100% OPERATIONAL & VERIFIED")
print("=================================================================")
