/**
 * Terraform Infrastructure as Code (IaC)
 * Provisions Cloudflare Workers KV and Serverless Worker for Student Task Manager
 * Uses Cloudflare Terraform Provider v5
 */

# 1. Provision Cloudflare Workers KV Namespace for persistent NoSQL storage
resource "cloudflare_workers_kv_namespace" "tasks" {
  account_id = var.cloudflare_account_id
  title      = "${var.project_name}-kv-${var.environment}"
}

# 2. Deploy Cloudflare Worker Script with KV Namespace & Environment Variable Bindings
resource "cloudflare_workers_script" "task_app" {
  account_id         = var.cloudflare_account_id
  script_name        = "${var.worker_name}-${var.environment}"
  content            = file("${path.module}/../application/worker.js")
  main_module        = "worker.js"
  compatibility_date = var.compatibility_date

  # Unified bindings list conforming to Cloudflare Terraform Provider v5
  bindings = [
    {
      type         = "kv_namespace"
      name         = "STUDENT_TASKS_KV"
      namespace_id = cloudflare_workers_kv_namespace.tasks.id
    },
    {
      type = "plain_text"
      name = "ENVIRONMENT"
      text = var.environment
    },
    {
      type = "plain_text"
      name = "APP_NAME"
      text = var.project_name
    }
  ]
}

# 3. Enable the *.workers.dev subdomain route (zero-cost serverless access)
resource "cloudflare_workers_script_subdomain" "task_app_subdomain" {
  count            = var.enable_workers_dev ? 1 : 0
  account_id       = var.cloudflare_account_id
  script_name      = cloudflare_workers_script.task_app.script_name
  enabled          = true
  previews_enabled = false
}

# 4. (Optional) Custom Domain Route if Zone ID and Custom Domain are configured
resource "cloudflare_workers_route" "custom_route" {
  count   = var.zone_id != null && var.custom_domain != null ? 1 : 0
  zone_id = var.zone_id
  pattern = "${var.custom_domain}/*"
  script  = cloudflare_workers_script.task_app.script_name
}
