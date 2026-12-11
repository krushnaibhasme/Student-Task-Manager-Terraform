variable "account_id" {
  type        = string
  description = "The Cloudflare Account ID"
}

variable "script_name" {
  type        = string
  description = "The registered script name of the Worker"
}

variable "script_path" {
  type        = string
  description = "Local path to the worker.js bundle file"
}

variable "main_module" {
  type        = string
  default     = "worker.js"
  description = "Entry point module name"
}

variable "compatibility_date" {
  type        = string
  default     = "2024-04-01"
  description = "Cloudflare Worker compatibility runtime date"
}

variable "kv_binding_name" {
  type        = string
  default     = "STUDENT_TASKS_KV"
  description = "The JavaScript global binding variable name for KV"
}

variable "kv_namespace_id" {
  type        = string
  description = "The ID of the KV namespace to bind to"
}

variable "environment" {
  type        = string
  default     = "prod"
  description = "Environment tier (dev, test, prod)"
}

variable "app_name" {
  type        = string
  default     = "student-task-manager"
  description = "Application name for metadata"
}

variable "enable_workers_dev" {
  type        = bool
  default     = true
  description = "Whether to enable *.workers.dev route"
}

variable "zone_id" {
  type        = string
  default     = null
  description = "Optional Cloudflare Zone ID for custom domain"
}

variable "custom_domain" {
  type        = string
  default     = null
  description = "Optional custom domain name"
}
