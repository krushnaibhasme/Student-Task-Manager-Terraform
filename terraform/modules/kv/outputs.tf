output "id" {
  description = "The unique identifier of the provisioned KV namespace"
  value       = cloudflare_workers_kv_namespace.tasks.id
}

output "title" {
  description = "The title of the provisioned KV namespace"
  value       = cloudflare_workers_kv_namespace.tasks.title
}
