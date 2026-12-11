/**
 * Module: Cloudflare Workers KV Namespace
 * Provisions a persistent, globally distributed NoSQL key-value namespace.
 */

resource "cloudflare_workers_kv_namespace" "tasks" {
  account_id = var.account_id
  title      = var.title
}
