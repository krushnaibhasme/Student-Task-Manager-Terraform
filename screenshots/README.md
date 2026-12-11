# Project Screenshots & Architecture Reference

This directory stores visual architecture diagrams and UI screenshots for the **Automated Deployment of a Serverless Student Task Management Application Using Terraform-Based Infrastructure as Code**.

---

## 1. System Architecture Diagram

![Serverless Architecture Diagram](architecture.svg)

```
[Developer / Local Git]
       │
       ▼ (git push)
[GitHub Actions CI/CD]
       │
       ├─► Linting & Node Syntax Verification
       ├─► Terraform Init & Validate
       └─► Terraform Apply (via Cloudflare Provider v4)
             │
             ▼
┌─────────────────────────────────────────────────────────────┐
│                 Cloudflare Global Network                   │
│                                                             │
│   ┌─────────────────────────────────────────────────────┐   │
│   │  Cloudflare Worker: student-task-manager-prod       │   │
│   │                                                     │   │
│   │  • Serves Single-Page App (HTML5 / CSS3 / VanillaJS)│   │
│   │  • REST API Engine (/api/tasks, /api/health)        │   │
│   └──────────────────────────┬──────────────────────────┘   │
│                              │ KV Binding                   │
│                              ▼                              │
│   ┌─────────────────────────────────────────────────────┐   │
│   │  Cloudflare Workers KV: student-task-manager-kv-prod│   │
│   │                                                     │   │
│   │  • Key: task:{uuid}                                 │   │
│   │  • Value: Serialized JSON Task Record               │   │
│   └─────────────────────────────────────────────────────┘   │
└──────────────────────────────▲──────────────────────────────┘
                               │ HTTPS (< 50ms Edge Latency)
                               │
                    [Student Web Browser]
```

---

## 2. Web Application UI Layouts

### A. Main Dashboard & Tasks Overview
```
┌─────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ [🎓] Student Task Manager          [🟢 Edge Active (DME)]   [⬇ Load Demo Tasks]   [+ New Task]           │
├─────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                                         │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────────────────┐ │
│  │ Total Tasks      │  │ Pending          │  │ In Progress      │  │ Completed                        │ │
│  │       4          │  │        2         │  │        1         │  │       1              [ 25% ]     │ │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘  └──────────────────────────────────┘ │
│                                                                                                         │
│  ┌───────────────────────────────────────────────────────────────────────────────────────────────────┐  │
│  │ 🔍 Search tasks by title, course, description or tag...                                           │  │
│  ├───────────────────────────────────────────────────────────────────────────────────────────────────┤  │
│  │ [All Tasks] [Pending] [In Progress] [Completed] │ [All Courses ▾] [All Priorities ▾] [Due Date ▾]│  │
│  └───────────────────────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                                         │
│  TASK CARDS:                                                                                            │
│  ┌──────────────────────────────────────┐       ┌──────────────────────────────────────┐                │
│  │ [CS 201] [Assignment]        [HIGH]  │       │ [MATH 240] [Exam Prep]       [HIGH]  │                │
│  │ ☐ Implement Red-Black Tree in C++    │       │ ☐ Linear Algebra Midterm Prep        │                │
│  │ Build self-balancing binary search...│       │ Review chapters 5 & 6: eigenvalues...│                │
│  │ #algorithms #c++ #trees              │       │ #math #eigenvalues #exam             │                │
│  │ 📅 Due in 2 days          [✎ Edit] [🗑]│     │ 📅 Due in 5 days          [✎ Edit] [🗑]│               │
│  └──────────────────────────────────────┘       └──────────────────────────────────────┘                │
│                                                                                                         │
│  ┌──────────────────────────────────────┐       ┌──────────────────────────────────────┐                │
│  │ [CS 305] [Lab Work]        [MEDIUM]  │       │ [CS 420] [Reading]            [LOW]  │                │
│  │ ☐ Design Relational Schema           │       │ ☑ Read Chapter 4: Edge Computing     │                │
│  │ Normalize tables to 3NF and BCNF...  │       │ Summarize latency benefits...        │                │
│  │ #sql #database                       │       │ #cloud #serverless                   │                │
│  │ 📅 In 7 days              [✎ Edit] [🗑]│     │ 📅 Completed              [✎ Edit] [🗑]│               │
│  └──────────────────────────────────────┘       └──────────────────────────────────────┘                │
└─────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### B. Add / Edit Task Modal
```
┌────────────────────────────────────────────────────────────────┐
│ Add New Student Task                                       [✕] │
├────────────────────────────────────────────────────────────────┤
│ Task Title *                                                   │
│ [ Implement Dijkstra's Algorithm                             ] │
│                                                                │
│ Course / Subject *                  Category                   │
│ [ CS 201 - Algorithms           ]   [ Assignment            ▾] │
│                                                                │
│ Due Date & Time *                   Priority                   │
│ [ 2026-11-28T23:59              ]   [ High Priority         ▾] │
│                                                                │
│ Status                              Tags (comma-separated)     │
│ [ Pending                       ▾]  [ graphs, pathfinding, c++ ] │
│                                                                │
│ Description                                                    │
│ [ Implement adjacency list representation and priority queue ] │
│ [ based shortest path solver with automated tests.           ] │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│                                      [Cancel]  [ Save Task ]   │
└────────────────────────────────────────────────────────────────┘
```

---

## 3. Terraform Deployment CLI Output Example

```bash
$ cd terraform
$ terraform apply -auto-approve

Terraform used the selected providers to generate the following execution plan.
Resource actions are indicated with the following symbols:
  + create

Terraform will perform the following actions:

  # cloudflare_workers_kv_namespace.tasks will be created
  + resource "cloudflare_workers_kv_namespace" "tasks" {
      + account_id = "023e105f4ecef8ad9ca31a8372d0c353"
      + id         = (known after apply)
      + title      = "student-task-manager-kv-prod"
    }

  # cloudflare_workers_script.task_app will be created
  + resource "cloudflare_workers_script" "task_app" {
      + account_id         = "023e105f4ecef8ad9ca31a8372d0c353"
      + compatibility_date = "2024-04-01"
      + content            = (known after apply)
      + id                 = (known after apply)
      + main_module        = "worker.js"
      + script_name        = "student-task-manager-prod"

      + bindings = [
          + {
              + name         = "STUDENT_TASKS_KV"
              + namespace_id = (known after apply)
              + type         = "kv_namespace"
            },
          + {
              + name = "ENVIRONMENT"
              + text = "prod"
              + type = "plain_text"
            },
          + {
              + name = "APP_NAME"
              + text = "student-task-manager"
              + type = "plain_text"
            },
        ]
    }

  # cloudflare_workers_script_subdomain.task_app_subdomain[0] will be created
  + resource "cloudflare_workers_script_subdomain" "task_app_subdomain" {
      + account_id  = "023e105f4ecef8ad9ca31a8372d0c353"
      + enabled     = true
      + id          = (known after apply)
      + script_name = "student-task-manager-prod"
    }

Plan: 3 to add, 0 to change, 0 to destroy.

Changes to Outputs:
  + access_instructions   = "Your application is deployed! Access it at: https://student-task-manager-prod.<your-cloudflare-subdomain>.workers.dev"
  + environment           = "prod"
  + kv_namespace_id       = (known after apply)
  + kv_namespace_title    = "student-task-manager-kv-prod"
  + worker_name           = "student-task-manager-prod"
  + workers_dev_enabled   = true

cloudflare_workers_kv_namespace.tasks: Creating...
cloudflare_workers_kv_namespace.tasks: Creation complete after 1s [id=9b841753fcbe44b5840618ce5cf864c3]
cloudflare_worker_script.task_app: Creating...
cloudflare_worker_script.task_app: Creation complete after 2s [id=student-task-manager-prod]
cloudflare_workers_script_subdomain.task_app_subdomain[0]: Creating...
cloudflare_workers_script_subdomain.task_app_subdomain[0]: Creation complete after 1s

Apply complete! Resources: 3 added, 0 changed, 0 destroyed.

Outputs:

access_instructions = "Your application is deployed! Access it at: https://student-task-manager-prod.<your-cloudflare-subdomain>.workers.dev"
environment = "prod"
kv_namespace_id = "9b841753fcbe44b5840618ce5cf864c3"
kv_namespace_title = "student-task-manager-kv-prod"
worker_name = "student-task-manager-prod"
workers_dev_enabled = true
```

---

## 4. How to Capture & Add Your Own Screenshots

1. **Deploy the application** following the instructions in the main [`README.md`](../README.md).
2. **Open the deployed web URL** in your browser.
3. Click **"Load Demo Tasks"** in the top navigation bar to populate realistic sample student tasks.
4. Take a screenshot (Windows: `Win + Shift + S`, macOS: `Cmd + Shift + 4`).
5. Save your images into this `screenshots/` directory (e.g. `dashboard.png`, `add-modal.png`, `terraform-output.png`).
