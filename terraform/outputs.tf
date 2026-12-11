output "kv_namespace_id" {
  description = "The unique identifier of the Cloudflare Workers KV namespace"
  value       = cloudflare_workers_kv_namespace.tasks.id
}

output "kv_namespace_title" {
  description = "The human-readable title of the KV namespace"
  value       = cloudflare_workers_kv_namespace.tasks.title
}

output "worker_name" {
  description = "The registered script name of the deployed Cloudflare Worker"
  value       = cloudflare_workers_script.task_app.script_name
}

output "environment" {
  description = "The environment tier deployed"
  value       = var.environment
}

output "workers_dev_enabled" {
  description = "Whether the *.workers.dev subdomain route was enabled"
  value       = var.enable_workers_dev
}

output "access_instructions" {
  description = "Instructions on how to access and test the deployed Student Task Manager"
  value       = "Your application is deployed! If workers.dev is enabled, access it at: https://${cloudflare_workers_script.task_app.script_name}.<your-cloudflare-subdomain>.workers.dev (Check your Cloudflare Dashboard under Workers & Pages to see your account's workers.dev subdomain name)."
}
