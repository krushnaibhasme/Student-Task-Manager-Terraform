variable "cloudflare_api_token" {
  description = "Cloudflare API Token with Workers Scripts:Edit and Workers KV Storage:Edit permissions"
  type        = string
  sensitive   = true
}

variable "cloudflare_account_id" {
  description = "Cloudflare Account ID (available in Cloudflare Dashboard under Workers & Pages or Overview)"
  type        = string
}

variable "project_name" {
  description = "Base project name used in resource naming and tags"
  type        = string
  default     = "student-task-manager"
}

variable "environment" {
  description = "Deployment environment (e.g., dev, staging, prod)"
  type        = string
  default     = "prod"

  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Environment must be one of: dev, staging, prod."
  }
}

variable "worker_name" {
  description = "Name of the Cloudflare Worker script"
  type        = string
  default     = "student-task-manager"
}

variable "compatibility_date" {
  description = "Cloudflare Workers runtime compatibility date"
  type        = string
  default     = "2024-04-01"
}

variable "enable_workers_dev" {
  description = "Whether to publish the Worker on the *.workers.dev subdomain route"
  type        = bool
  default     = true
}

variable "zone_id" {
  description = "(Optional) Cloudflare Zone ID if binding the Worker to a custom domain route"
  type        = string
  default     = null
}

variable "custom_domain" {
  description = "(Optional) Custom domain name for the worker route (e.g. tasks.yourdomain.com)"
  type        = string
  default     = null
}
