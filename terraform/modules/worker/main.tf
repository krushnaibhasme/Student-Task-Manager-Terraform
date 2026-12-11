/**
 * Module: Cloudflare Worker Script
 * Deploys the V8 serverless compute script with KV bindings, environment flags,
 * and configures the workers.dev subdomain routing.
 */

resource "cloudflare_workers_script" "task_app" {
  account_id         = var.account_id
  script_name        = var.script_name
  content            = file(var.script_path)
  main_module        = var.main_module
  compatibility_date = var.compatibility_date

  bindings = [
    {
      type         = "kv_namespace"
      name         = var.kv_binding_name
      namespace_id = var.kv_namespace_id
    },
    {
      type = "plain_text"
      name = "ENVIRONMENT"
      text = var.environment
    },
    {
      type = "plain_text"
      name = "APP_NAME"
      text = var.app_name
    }
  ]
}

resource "cloudflare_workers_script_subdomain" "subdomain" {
  count            = var.enable_workers_dev ? 1 : 0
  account_id       = var.account_id
  script_name      = cloudflare_workers_script.task_app.script_name
  enabled          = true
  previews_enabled = false
}

resource "cloudflare_workers_route" "custom_route" {
  count   = var.zone_id != null && var.custom_domain != null ? 1 : 0
  zone_id = var.zone_id
  pattern = "${var.custom_domain}/*"
  script  = cloudflare_workers_script.task_app.script_name
}
