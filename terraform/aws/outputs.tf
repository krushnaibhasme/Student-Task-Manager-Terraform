/**
 * AWS Infrastructure as Code (IaC) - Outputs
 * Returns connection endpoints, IP addresses, and identifiers after deployment.
 */

output "vpc_id" {
  description = "The ID of the custom VPC"
  value       = aws_vpc.main.id
}

output "public_subnets" {
  description = "IDs of the public subnets across 2 AZs"
  value       = aws_subnet.public[*].id
}

output "private_subnets" {
  description = "IDs of the private subnets across 2 AZs"
  value       = aws_subnet.private[*].id
}

output "s3_bucket_name" {
  description = "Name of the S3 storage bucket"
  value       = aws_s3_bucket.app_storage.id
}

output "s3_bucket_arn" {
  description = "ARN of the S3 storage bucket"
  value       = aws_s3_bucket.app_storage.arn
}

output "ec2_public_ip" {
  description = "Public IPv4 address of the EC2 student task manager server"
  value       = var.enable_ec2_rds ? aws_instance.app_server[0].public_ip : null
}

output "ec2_app_url" {
  description = "HTTP access URL for the EC2 server application"
  value       = var.enable_ec2_rds ? "http://${aws_instance.app_server[0].public_ip}:3000" : null
}

output "rds_endpoint" {
  description = "Connection endpoint address for the private RDS database"
  value       = var.enable_ec2_rds ? aws_db_instance.database[0].endpoint : null
}

output "rds_database_name" {
  description = "Database name inside the RDS instance"
  value       = var.enable_ec2_rds ? aws_db_instance.database[0].db_name : null
}

output "dynamodb_table_name" {
  description = "Name of the Amazon DynamoDB table for student tasks"
  value       = var.enable_serverless ? aws_dynamodb_table.tasks_table[0].name : null
}

output "lambda_function_arn" {
  description = "ARN of the serverless Lambda function"
  value       = var.enable_serverless ? aws_lambda_function.api_handler[0].arn : null
}

output "api_gateway_url" {
  description = "HTTP API Gateway invoke URL for the serverless REST API"
  value       = var.enable_serverless ? aws_apigatewayv2_stage.default_stage[0].invoke_url : null
}
