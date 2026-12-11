variable "account_id" {
  type        = string
  description = "The Cloudflare Account ID where the KV namespace will be provisioned"
}

variable "title" {
  type        = string
  description = "The unique title or name for the Workers KV namespace"
}
