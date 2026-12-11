output "script_name" {
  description = "The registered script name of the Worker"
  value       = cloudflare_workers_script.task_app.script_name
}

output "id" {
  description = "The unique identifier of the deployed script"
  value       = cloudflare_workers_script.task_app.id
}
