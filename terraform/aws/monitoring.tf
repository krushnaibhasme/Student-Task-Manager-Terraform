/**
 * AWS Monitoring & Observability
 * Provisions Amazon CloudWatch Log Groups, CPU Metric Alarms,
 * and AWS CloudTrail audit logging.
 */

# 1. CloudWatch Log Group for EC2 Application Logs
resource "aws_cloudwatch_log_group" "app_logs" {
  name              = "/aws/ec2/${var.project_name}-${var.environment}"
  retention_in_days = 14

  tags = {
    Name = "${var.project_name}-log-group-${var.environment}"
  }
}

# 2. CloudWatch Metric Alarm for EC2 CPU Utilization
resource "aws_cloudwatch_metric_alarm" "ec2_cpu_alarm" {
  count               = var.enable_ec2_rds && var.enable_monitoring ? 1 : 0
  alarm_name          = "${var.project_name}-ec2-high-cpu-${var.environment}"
  comparison_operator = "GreaterThanOrEqualToThreshold"
  evaluation_periods  = 2
  metric_name         = "CPUUtilization"
  namespace           = "AWS/EC2"
  period              = 300
  statistic           = "Average"
  threshold           = 80
  alarm_description   = "Triggers when EC2 Student Task Manager CPU exceeds 80% for 10 minutes"

  dimensions = {
    InstanceId = aws_instance.app_server[0].id
  }

  tags = {
    Name = "${var.project_name}-cpu-alarm-${var.environment}"
  }
}

# 3. CloudWatch Metric Alarm for Lambda Errors (Serverless)
resource "aws_cloudwatch_metric_alarm" "lambda_error_alarm" {
  count               = var.enable_serverless && var.enable_monitoring ? 1 : 0
  alarm_name          = "${var.project_name}-lambda-errors-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 1
  metric_name         = "Errors"
  namespace           = "AWS/Lambda"
  period              = 60
  statistic           = "Sum"
  threshold           = 5
  alarm_description   = "Triggers when Lambda invocation errors exceed 5 in 1 minute"

  dimensions = {
    FunctionName = aws_lambda_function.api_handler[0].function_name
  }

  tags = {
    Name = "${var.project_name}-lambda-error-alarm-${var.environment}"
  }
}

# 4. S3 Bucket for CloudTrail Audit Logs
resource "aws_s3_bucket" "cloudtrail_bucket" {
  bucket        = "${var.project_name}-cloudtrail-${var.environment}-${random_id.bucket_suffix.hex}"
  force_destroy = true

  tags = {
    Name = "${var.project_name}-cloudtrail-bucket-${var.environment}"
  }
}

resource "aws_s3_bucket_policy" "cloudtrail_bucket_policy" {
  bucket = aws_s3_bucket.cloudtrail_bucket.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "AWSCloudTrailAclCheck"
        Effect = "Allow"
        Principal = {
          Service = "cloudtrail.amazonaws.com"
        }
        Action   = "s3:GetBucketAcl"
        Resource = aws_s3_bucket.cloudtrail_bucket.arn
      },
      {
        Sid    = "AWSCloudTrailWrite"
        Effect = "Allow"
        Principal = {
          Service = "cloudtrail.amazonaws.com"
        }
        Action   = "s3:PutObject"
        Resource = "${aws_s3_bucket.cloudtrail_bucket.arn}/prefix/AWSLogs/*"
        Condition = {
          StringEquals = {
            "s3:x-amz-acl" = "bucket-owner-full-control"
          }
        }
      }
    ]
  })
}

# 5. AWS CloudTrail for Infrastructure Auditing
resource "aws_cloudtrail" "main_trail" {
  name                          = "${var.project_name}-trail-${var.environment}"
  s3_bucket_name                = aws_s3_bucket.cloudtrail_bucket.id
  s3_key_prefix                 = "prefix"
  include_global_service_events = true
  is_multi_region_trail         = false
  enable_logging                = false # Kept disabled by default to avoid CloudTrail free-tier charges

  depends_on = [aws_s3_bucket_policy.cloudtrail_bucket_policy]

  tags = {
    Name = "${var.project_name}-trail-${var.environment}"
  }
}
