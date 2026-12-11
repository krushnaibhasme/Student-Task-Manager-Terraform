/**
 * AWS Identity & Access Management (IAM) Roles & Policies
 * Enforces least-privilege principle for EC2 instances and Lambda serverless functions.
 */

# ------------------------------------------------------------------------------
# 1. IAM Role & Policies for EC2 Application Server
# ------------------------------------------------------------------------------

# EC2 Assume Role Trust Policy
data "aws_iam_policy_document" "ec2_trust_policy" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ec2.amazonaws.com"]
    }
  }
}

# IAM Role for EC2 Instance
resource "aws_iam_role" "ec2_role" {
  name               = "${var.project_name}-ec2-role-${var.environment}"
  assume_role_policy = data.aws_iam_policy_document.ec2_trust_policy.json

  tags = {
    Name = "${var.project_name}-ec2-role-${var.environment}"
  }
}

# IAM Instance Profile linking Role to EC2 Instance
resource "aws_iam_instance_profile" "ec2_profile" {
  name = "${var.project_name}-ec2-profile-${var.environment}"
  role = aws_iam_role.ec2_role.name
}

# IAM Policy: CloudWatch Logs and Metrics for EC2
resource "aws_iam_policy" "cloudwatch_policy" {
  name        = "${var.project_name}-cloudwatch-policy-${var.environment}"
  description = "Allows EC2 instances to push application logs and custom metrics to CloudWatch"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents",
          "logs:DescribeLogStreams"
        ]
        Resource = "arn:aws:logs:*:*:*"
      },
      {
        Effect = "Allow"
        Action = [
          "cloudwatch:PutMetricData",
          "cloudwatch:GetMetricData",
          "cloudwatch:ListMetrics"
        ]
        Resource = "*"
      }
    ]
  })
}

# IAM Policy: S3 Read/Write for Student Task Media & Backups
resource "aws_iam_policy" "s3_access_policy" {
  name        = "${var.project_name}-s3-policy-${var.environment}"
  description = "Grants least-privilege access to the project S3 bucket"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject",
          "s3:ListBucket"
        ]
        Resource = [
          aws_s3_bucket.app_storage.arn,
          "${aws_s3_bucket.app_storage.arn}/*"
        ]
      }
    ]
  })
}

# Attach Policies to EC2 IAM Role
resource "aws_iam_role_policy_attachment" "ec2_cloudwatch_attach" {
  role       = aws_iam_role.ec2_role.name
  policy_arn = aws_iam_policy.cloudwatch_policy.arn
}

resource "aws_iam_role_policy_attachment" "ec2_s3_attach" {
  role       = aws_iam_role.ec2_role.name
  policy_arn = aws_iam_policy.s3_access_policy.arn
}

# ------------------------------------------------------------------------------
# 2. IAM Role & Policies for Serverless Lambda Execution
# ------------------------------------------------------------------------------

# Lambda Assume Role Trust Policy
data "aws_iam_policy_document" "lambda_trust_policy" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

# IAM Role for AWS Lambda Function
resource "aws_iam_role" "lambda_role" {
  count              = var.enable_serverless ? 1 : 0
  name               = "${var.project_name}-lambda-role-${var.environment}"
  assume_role_policy = data.aws_iam_policy_document.lambda_trust_policy.json

  tags = {
    Name = "${var.project_name}-lambda-role-${var.environment}"
  }
}

# Lambda DynamoDB CRUD Access Policy
resource "aws_iam_policy" "lambda_dynamodb_policy" {
  count       = var.enable_serverless ? 1 : 0
  name        = "${var.project_name}-lambda-dynamodb-policy-${var.environment}"
  description = "Allows Lambda function to perform CRUD operations on DynamoDB tasks table"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:DeleteItem",
          "dynamodb:Scan",
          "dynamodb:Query",
          "dynamodb:BatchWriteItem"
        ]
        Resource = [
          aws_dynamodb_table.tasks_table[0].arn,
          "${aws_dynamodb_table.tasks_table[0].arn}/*"
        ]
      }
    ]
  })
}

# Attach Managed Basic Execution Role to Lambda (CloudWatch Logs)
resource "aws_iam_role_policy_attachment" "lambda_basic_execution" {
  count      = var.enable_serverless ? 1 : 0
  role       = aws_iam_role.lambda_role[0].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# Attach DynamoDB Policy to Lambda
resource "aws_iam_role_policy_attachment" "lambda_dynamodb_attach" {
  count      = var.enable_serverless ? 1 : 0
  role       = aws_iam_role.lambda_role[0].name
  policy_arn = aws_iam_policy.lambda_dynamodb_policy[0].arn
}
