/**
 * AWS Storage - Amazon S3 Bucket
 * Provisions a secure, encrypted object storage bucket for static web application assets,
 * student coursework file attachments, and automated database backups.
 */

# Generate a random suffix for global S3 bucket name uniqueness
resource "random_id" "bucket_suffix" {
  byte_length = 4
}

# 1. Main S3 Bucket
resource "aws_s3_bucket" "app_storage" {
  bucket        = "${var.project_name}-storage-${var.environment}-${random_id.bucket_suffix.hex}"
  force_destroy = true

  tags = {
    Name        = "${var.project_name}-storage-${var.environment}"
    Description = "Storage for Student Task Manager frontend assets and attachments"
  }
}

# 2. S3 Bucket Versioning (Preserves object history for rollback and safety)
resource "aws_s3_bucket_versioning" "storage_versioning" {
  bucket = aws_s3_bucket.app_storage.id

  versioning_configuration {
    status = "Enabled"
  }
}

# 3. Server-Side Encryption (Enforces AES-256 encryption at rest)
resource "aws_s3_bucket_server_side_encryption_configuration" "storage_encryption" {
  bucket = aws_s3_bucket.app_storage.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# 4. Public Access Block (Security Best Practice: blocks accidental public exposure)
resource "aws_s3_bucket_public_access_block" "storage_public_block" {
  bucket = aws_s3_bucket.app_storage.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# 5. Lifecycle Rule (Transitions older backups to standard IA after 90 days)
resource "aws_s3_bucket_lifecycle_configuration" "storage_lifecycle" {
  bucket = aws_s3_bucket.app_storage.id

  rule {
    id     = "archive-old-versions"
    status = "Enabled"

    noncurrent_version_transition {
      noncurrent_days = 90
      storage_class   = "STANDARD_IA"
    }

    noncurrent_version_expiration {
      noncurrent_days = 365
    }
  }
}
