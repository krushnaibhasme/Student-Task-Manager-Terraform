# Automated Deployment of a Serverless Student Task Management Application Using Terraform-Based Infrastructure as Code

[![Terraform](https://img.shields.io/badge/Terraform-1.8+-844fba?logo=terraform&logoColor=white)](https://www.terraform.io/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Workers KV](https://img.shields.io/badge/Cloudflare-Workers_KV-0284c7?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/kv/)
[![CI/CD](https://img.shields.io/badge/CI%2FCD-GitHub_Actions-2088ff?logo=github-actions&logoColor=white)](https://github.com/features/actions)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A complete, beginner-friendly, production-ready serverless student task and assignment tracking application. The entire cloud infrastructure (compute, REST API, storage, and DNS routing) is provisioned automatically using **Terraform Infrastructure as Code (IaC)** and deployed globally across Cloudflare's edge network with **GitHub Actions CI/CD**.

No traditional origin servers, virtual machines, or heavy databases are used. **Zero MongoDB, Zero Firebase, Zero Render, Zero Vercel.**

---

## 📑 Table of Contents
1. [Architecture Overview](#-architecture-overview)
2. [Key Features](#-key-features)
3. [Technology Stack](#-technology-stack)
4. [Project Folder Structure](#-project-folder-structure)
5. [Prerequisites](#-prerequisites)
6. [Step-by-Step Setup Guide](#-step-by-step-setup-guide)
   - [Step 1: Obtain Cloudflare Credentials](#step-1-obtain-cloudflare-credentials)
   - [Step 2: Clone and Configure Project](#step-2-clone-and-configure-project)
   - [Step 3: Deploy Infrastructure with Terraform](#step-3-deploy-infrastructure-with-terraform)
   - [Step 4: Access and Use the Application](#step-4-access-and-use-the-application)
7. [Automated CI/CD Deployment with GitHub Actions](#-automated-cicd-deployment-with-github-actions)
8. [REST API Documentation](#-rest-api-documentation)
9. [Local Frontend Development & Rebuilding](#-local-frontend-development--rebuilding)
10. [Clean Up / Teardown](#-clean-up--teardown)
11. [Troubleshooting & FAQ](#-troubleshooting--faq)

---

## 🏛 Architecture Overview

```
                      ┌────────────────────────────────────────┐
                      │            Student Browser             │
                      │  (HTML5, CSS3 Grid/Flex, Vanilla JS)   │
                      └──────────────────┬─────────────────────┘
                                         │ HTTPS Requests (< 50ms)
                                         ▼
                      ┌────────────────────────────────────────┐
                      │        Cloudflare Global Edge          │
                      │                                        │
                      │  ┌──────────────────────────────────┐  │
                      │  │ Cloudflare Worker                │  │
                      │  │ • Serves Web App Interface       │  │
                      │  │ • Handles REST API (/api/tasks)  │  │
                      │  └──────────────────┬───────────────┘  │
                      │                     │ KV Binding       │
                      │                     ▼                  │
                      │  ┌──────────────────────────────────┐  │
                      │  │ Cloudflare Workers KV Namespace  │  │
                      │  │ • Key: task:{uuid}               │  │
                      │  │ • Low-Latency NoSQL Store        │  │
                      │  └──────────────────────────────────┘  │
                      └──────────────────▲─────────────────────┘
                                         │
                                         │ Provisioned & Managed By
                                         │
                      ┌──────────────────┴─────────────────────┐
                      │             Terraform IaC              │
                      │ (Cloudflare Provider v5)               │
                      │                                        │
                      │ • cloudflare_workers_kv_namespace      │
                      │ • cloudflare_workers_script            │
                      │ • cloudflare_workers_script_subdomain  │
                      └──────────────────▲─────────────────────┘
                                         │
                                         │ Automated Trigger
                                         │
                      ┌──────────────────┴─────────────────────┐
                      │          GitHub Actions CI/CD          │
                      │  • Syntax Validation & Terraform Lint  │
                      │  • Automated Plan on PR                │
                      │  • Automated Apply on Push to Main     │
                      └────────────────────────────────────────┘
```

---

## ✨ Key Features

### 🎓 Student Task Management Web App
* **Assignment & Task Tracking:** Add tasks with Title, Course/Subject, Category (*Assignment, Exam Prep, Project, Lab Work, Reading*), Due Date & Time, Priority, and Tags.
* **1-Click Completion Toggle:** Quickly mark tasks as Completed or Pending directly from the card.
* **Smart Due Date Badges:** Color-coded indicators for *Overdue!*, *Due Today*, *Due Tomorrow*, or days remaining.
* **Live Search & Dynamic Filters:** Instant search across title, course, tags, and description. Filter by Status (*All, Pending, In Progress, Completed*), Course name, or Priority level.
* **Task Metrics Dashboard:** Live summary cards displaying Total Tasks, Pending Tasks, In Progress, and Completion Rate percentage.
* **Demo Task Generator:** 1-click button to load realistic sample coursework tasks for immediate testing.
* **Edge Health Indicator:** Real-time ping to the `/api/health` endpoint showing edge connection and Cloudflare data center location code (Colo).

### ⚙️ Serverless & Cloud Infrastructure (IaC)
* **100% Terraform Provisioned:** Every resource (Worker Script, KV Namespace, and Workers.dev Route) is defined declaratively.
* **Global Low Latency:** Runs on Cloudflare's edge in 300+ cities worldwide with 0ms cold starts.
* **Zero Idle Cost:** Runs comfortably within Cloudflare's generous free tier (100,000 requests/day, 1GB KV storage).
* **Automated CI/CD:** GitHub Actions pipeline validates code syntax, formats Terraform, and applies infrastructure automatically on every commit.

---

## 💻 Technology Stack

| Component | Technology | Role |
| :--- | :--- | :--- |
| **Infrastructure as Code** | Terraform (`>= 1.5.0`) | Provisions Worker and KV Namespace declaratively |
| **Terraform Provider** | `cloudflare/cloudflare` (`~> 5.0`) | Official Cloudflare Terraform Provider v5 |
| **Backend Compute** | Cloudflare Workers (V8 Isolates) | Serverless REST API engine & asset delivery |
| **Database / Storage** | Cloudflare Workers KV | Globally replicated NoSQL Key-Value store |
| **Frontend Web** | Semantic HTML5, CSS3, Vanilla JS | Lightweight, responsive, zero-framework UI |
| **CI/CD Automation** | GitHub Actions | Automated validation, planning, and deployment |

---

## 📁 Project Folder Structure

```
student-task-manager-iac/
├── .github/
│   └── workflows/
│       └── deploy.yml              # GitHub Actions CI/CD automation workflow
├── application/
│   ├── index.html                  # Student Task Manager web application interface
│   ├── style.css                   # Modern responsive styles, cards & modal design
│   ├── app.js                      # Client-side JavaScript (API calls, filters, UI)
│   ├── build.js                    # Node build script to bundle assets into worker.js
│   ├── package.json                # Application metadata & build scripts
│   └── worker.js                   # Cloudflare Worker script (REST API + KV binding)
├── screenshots/
│   ├── architecture.svg            # Architecture visual diagram
│   └── README.md                   # UI layouts, sample CLI output & screenshot guide
├── terraform/
│   ├── versions.tf                 # Terraform version & Cloudflare provider constraints
│   ├── providers.tf                # Cloudflare provider configuration
│   ├── variables.tf                # Input variable declarations
│   ├── main.tf                     # KV namespace & Worker script resource definitions
│   ├── outputs.tf                  # Deployment outputs (IDs, script names, access URL)
│   └── terraform.tfvars.example    # Template for local environment variables
├── .gitignore                      # Git ignore rules (protects credentials & state)
└── README.md                       # Comprehensive beginner-friendly documentation
```

---

## 📋 Prerequisites

Before beginning, ensure you have:

1. A **[Cloudflare Account](https://dash.cloudflare.com/sign-up)** (Free tier works perfectly).
2. **[Terraform](https://developer.hashicorp.com/terraform/install)** installed on your machine (`terraform -v` >= 1.5.0).
3. **[Node.js](https://nodejs.org/)** installed (`node -v` >= 18.0.0).
4. **[Git](https://git-scm.com/)** installed.
5. (Optional) A **GitHub Account** if using the GitHub Actions CI/CD pipeline.

---

## 🚀 Step-by-Step Setup Guide

### Step 1: Obtain Cloudflare Credentials

You need two pieces of information from Cloudflare: your **Account ID** and an **API Token**.

#### A. Find Your Account ID:
1. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. In the left navigation sidebar, click on **Workers & Pages**.
3. On the right-hand side of the page, find **Account ID**.
4. Click **Click to copy** and save it in a safe place.
*(Note: If this is your first time using Workers, choose your free `*.workers.dev` subdomain name when prompted on this page).*

#### B. Create an API Token:
1. In the upper-right corner of the Cloudflare Dashboard, click your **User Profile icon** > **My Profile**.
2. In the left sidebar, click **API Tokens**.
3. Click the blue **Create Token** button.
4. Scroll down to **Custom Token** and click **Get started**.
5. Set the following options:
   * **Token name:** `student-task-manager-terraform`
   * **Permissions:**
     * `Account` | `Workers KV Storage` | `Edit`
     * `Account` | `Workers Scripts` | `Edit`
     * `Account` | `Account Settings` | `Read`
   * **Account Resources:** `Include` | `All accounts` (or select your specific account)
6. Click **Continue to summary**, then click **Create Token**.
7. **Copy the generated API Token immediately.** Cloudflare only displays this token once!

> [!IMPORTANT]
> Never commit your Cloudflare API Token or Account ID into public Git repositories. The repository includes a `.gitignore` configured to prevent accidental leakage.

---

### Step 2: Clone and Configure Project

1. Clone this repository or open the project directory:
   ```bash
   cd student-task-manager-iac
   ```

2. Navigate to the `terraform/` directory:
   ```bash
   cd terraform
   ```

3. Create your `terraform.tfvars` configuration file from the template:
   * **On Linux / macOS:**
     ```bash
     cp terraform.tfvars.example terraform.tfvars
     ```
   * **On Windows (PowerShell):**
     ```powershell
     Copy-Item terraform.tfvars.example terraform.tfvars
     ```

4. Open `terraform.tfvars` in your preferred editor (VS Code, Notepad, Vim) and replace the placeholders with your actual values:
   ```hcl
   cloudflare_api_token  = "YOUR_ACTUAL_CLOUDFLARE_API_TOKEN"
   cloudflare_account_id = "YOUR_ACTUAL_CLOUDFLARE_ACCOUNT_ID"

   project_name        = "student-task-manager"
   environment         = "prod"
   worker_name         = "student-task-manager"
   compatibility_date  = "2024-04-01"
   enable_workers_dev  = true
   ```

---

### Step 3: Deploy Infrastructure with Terraform

Execute the following commands inside the `terraform/` directory:

#### 1. Initialize Terraform:
Downloads the official Cloudflare provider plugin:
```bash
terraform init
```
*Expected output: `Terraform has been successfully initialized!`*

#### 2. Validate Configuration:
Checks syntax and resource configurations:
```bash
terraform validate
```
*Expected output: `Success! The configuration is valid.`*

#### 3. Preview Execution Plan:
Inspects exactly what resources Terraform will create in your Cloudflare account:
```bash
terraform plan
```
*You will see that 3 resources will be created:*
* `cloudflare_workers_kv_namespace.tasks`
* `cloudflare_workers_script.task_app`
* `cloudflare_workers_script_subdomain.task_app_subdomain[0]`

#### 4. Apply the Infrastructure:
Deploy the Worker and KV store:
```bash
terraform apply
```
*When prompted, type `yes` and press Enter.*

Within 10–20 seconds, Terraform provisions your storage, uploads your backend Worker code, connects the KV binding, and enables your `workers.dev` endpoint!

---

### Step 4: Access and Use the Application

When `terraform apply` finishes, it outputs access instructions:

```text
Outputs:

access_instructions = "Your application is deployed! Access it at: https://student-task-manager-prod.<your-subdomain>.workers.dev"
kv_namespace_id = "9b841753fcbe44b5840618ce5cf864c3"
worker_name = "student-task-manager-prod"
```

1. Open your browser and navigate to:
   ```text
   https://student-task-manager-prod.<your-workers-dev-subdomain>.workers.dev
   ```
   *(To check your subdomain, go to Cloudflare Dashboard > **Workers & Pages**).*

2. **Load Demo Tasks:** Click the **"Load Demo Tasks"** button in the header. The application communicates with Cloudflare Workers KV to populate sample student assignments.

3. **Explore Features:**
   * **Add Task:** Click **"+ New Task"**, fill out the title, course, due date, priority, and tags.
   * **Edit Task:** Click the pencil icon on any task card to update details.
   * **Complete Task:** Click the checkbox next to any task title to toggle status between Pending and Completed.
   * **Search & Filter:** Type keywords into the search bar or use the course and priority dropdowns to instantly filter tasks.
   * **Delete Task:** Click the trash icon to permanently remove a task from Cloudflare KV.

---

## 🔄 Automated CI/CD Deployment with GitHub Actions

The repository includes a ready-to-use GitHub Actions workflow at [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

### Setting Up Secrets in GitHub:
1. Push this repository to your GitHub account:
   ```bash
   git init
   git add .
   git commit -m "feat: initial commit of serverless student task manager"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/student-task-manager-iac.git
   git push -u origin main
   ```
2. In your GitHub repository, navigate to **Settings** > **Secrets and variables** > **Actions**.
3. Under **Repository secrets**, click **New repository secret** and add:
   * `CLOUDFLARE_API_TOKEN`: Your Cloudflare API Token.
   * `CLOUDFLARE_ACCOUNT_ID`: Your Cloudflare Account ID.

### How the Pipeline Works:
* **On Pull Request:** Runs `node application/build.js`, validates worker syntax, checks Terraform formatting (`terraform fmt -check`), and executes `terraform plan`.
* **On Push to `main`:** Automatically deploys changes by running `terraform apply -auto-approve` and publishes deployment outputs to the GitHub Actions Job Summary.
* **Manual Dispatch:** Supports triggering deployment directly via the GitHub Actions "Run workflow" button with an environment selector (`prod`, `staging`, `dev`).

---

## 📡 REST API Documentation

The Cloudflare Worker exposes a clean REST API under `/api/*` backed by Workers KV.

### Base URL:
`https://<worker-name>.<subdomain>.workers.dev/api`

### Endpoints:

| Method | Endpoint | Description | Request Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Health check & edge data center info | *None* |
| `GET` | `/api/tasks` | Retrieve all student tasks from KV | *None* |
| `POST` | `/api/tasks` | Create a new student task | JSON task payload |
| `GET` | `/api/tasks/:id` | Fetch a single task by ID | *None* |
| `PUT` | `/api/tasks/:id` | Update an existing task | JSON task payload |
| `PATCH` | `/api/tasks/:id/status`| Update task status (`Pending` / `In Progress` / `Completed`) | `{"status": "Completed"}` |
| `DELETE`| `/api/tasks/:id` | Delete task from Workers KV | *None* |
| `POST` | `/api/tasks/seed` | Seed demo student tasks into KV | *None* |

---

### Sample Requests & Responses

#### 1. Create a Task (`POST /api/tasks`)
**Request:**
```http
POST /api/tasks HTTP/1.1
Content-Type: application/json

{
  "title": "Implement Dijkstra Shortest Path",
  "course": "CS 201 - Data Structures & Algorithms",
  "category": "Assignment",
  "dueDate": "2026-11-28T23:59:00.000Z",
  "priority": "High",
  "status": "Pending",
  "tags": ["graphs", "algorithms", "c++"],
  "description": "Implement adjacency list representation and min-heap priority queue solver."
}
```

**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Student task created successfully",
  "task": {
    "id": "e8a93946-8809-4bf9-9b9f-d31e5f8f53f9",
    "title": "Implement Dijkstra Shortest Path",
    "course": "CS 201 - Data Structures & Algorithms",
    "category": "Assignment",
    "dueDate": "2026-11-28T23:59:00.000Z",
    "priority": "High",
    "status": "Pending",
    "tags": ["graphs", "algorithms", "c++"],
    "description": "Implement adjacency list representation and min-heap priority queue solver.",
    "createdAt": "2026-11-18T10:30:00.000Z",
    "updatedAt": "2026-11-18T10:30:00.000Z"
  }
}
```

#### 2. Health Check (`GET /api/health`)
**Response (`200 OK`):**
```json
{
  "status": "ok",
  "timestamp": "2026-11-18T10:30:00.000Z",
  "colo": "IAD",
  "country": "US",
  "environment": "prod",
  "kvConnected": true
}
```

---

## 🛠 Local Frontend Development & Rebuilding

If you edit the frontend files in `application/`:
* `application/index.html` (Markup & UI components)
* `application/style.css` (Design, theme variables & responsiveness)
* `application/app.js` (Client-side logic & API integration)

Run the build script to update the Worker bundle:
```bash
node application/build.js
```

Or using npm:
```bash
cd application
npm run build
```

Then re-apply Terraform from the `terraform/` directory:
```bash
cd ../terraform
terraform apply -auto-approve
```

---

## 🧹 Clean Up / Teardown

To destroy all provisioned cloud infrastructure and avoid any unintended usage, run:

```bash
cd terraform
terraform destroy
```

When prompted, type `yes`. Terraform will cleanly delete:
1. The `*.workers.dev` subdomain route.
2. The Cloudflare Worker script.
3. The Cloudflare Workers KV namespace and all stored tasks.

---

## ❓ Troubleshooting & FAQ

### 1. `Error: Authentication error (10000)`
* **Cause:** The provided `cloudflare_api_token` is incorrect or expired.
* **Fix:** Recheck your token in `terraform.tfvars`. Ensure the token has `Workers Scripts > Edit` and `Workers KV Storage > Edit` permissions.

### 2. `Error: workers.api.error.subdomain_required`
* **Cause:** Your Cloudflare account has not yet initialized a free `workers.dev` subdomain.
* **Fix:** Go to [Cloudflare Dashboard](https://dash.cloudflare.com/) > **Workers & Pages**. You will be prompted to choose a subdomain prefix (e.g., `yourname.workers.dev`). Once saved, re-run `terraform apply`.

### 3. `Error: Could not find account with ID`
* **Cause:** The `cloudflare_account_id` value in `terraform.tfvars` is incorrect.
* **Fix:** In Cloudflare Dashboard, go to **Workers & Pages** and look at the right sidebar for **Account ID**. Ensure there are no leading/trailing spaces when pasting.

### 4. How do I bind a Custom Domain?
* If you have a custom domain managed on Cloudflare DNS:
  1. Find your **Zone ID** in the Cloudflare Dashboard under your domain overview.
  2. In `terraform/terraform.tfvars`, set:
     ```hcl
     zone_id       = "your_zone_id_here"
     custom_domain = "tasks.yourdomain.com"
     ```
  3. Re-run `terraform apply`.

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).
# Student-Task-Manager-Terraform
Automated deployment of a serverless student task management application using Terraform and Cloudflare Workers.
