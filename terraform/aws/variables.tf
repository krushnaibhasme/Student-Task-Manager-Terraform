/**
 * AWS Infrastructure as Code (IaC) - Input Variables
 */

variable "aws_region" {
  type        = string
  default     = "us-east-1"
  description = "Target AWS Region for provisioning resources (e.g., us-east-1, us-west-2, ap-south-1)"
}

variable "project_name" {
  type        = string
  default     = "student-task-manager"
  description = "Project name prefix used for naming all AWS resources"
}

variable "environment" {
  type        = string
  default     = "prod"
  description = "Deployment environment tier (dev, staging, prod)"
}

variable "vpc_cidr" {
  type        = string
  default     = "10.0.0.0/16"
  description = "CIDR block for the custom VPC"
}

variable "public_subnet_cidrs" {
  type        = list(string)
  default     = ["10.0.1.0/24", "10.0.2.0/24"]
  description = "CIDR blocks for public subnets across 2 Availability Zones"
}

variable "private_subnet_cidrs" {
  type        = list(string)
  default     = ["10.0.10.0/24", "10.0.20.0/24"]
  description = "CIDR blocks for private subnets across 2 Availability Zones"
}

variable "instance_type" {
  type        = string
  default     = "t3.micro"
  description = "EC2 instance size (Free Tier eligible: t2.micro or t3.micro)"
}

variable "key_name" {
  type        = string
  default     = null
  description = "Optional existing EC2 Key Pair name for SSH administration"
}

variable "admin_cidr" {
  type        = string
  default     = "0.0.0.0/0"
  description = "CIDR block allowed for SSH administrative access (restrict to your IP in production)"
}

variable "db_engine" {
  type        = string
  default     = "postgres"
  description = "Relational database engine for RDS: postgres or mysql"
}

variable "db_instance_class" {
  type        = string
  default     = "db.t3.micro"
  description = "RDS instance compute class"
}

variable "db_name" {
  type        = string
  default     = "student_tasks_db"
  description = "Initial relational database name created inside RDS"
}

variable "db_username" {
  type        = string
  default     = "taskadmin"
  description = "Master username for the RDS database instance"
}

variable "db_password" {
  type        = string
  default     = "StudentTasksPass2026!"
  sensitive   = true
  description = "Master password for the RDS database instance (minimum 8 characters)"
}

variable "enable_serverless" {
  type        = bool
  default     = true
  description = "Whether to provision the AWS Serverless stack (DynamoDB + Lambda + API Gateway)"
}

variable "enable_ec2_rds" {
  type        = bool
  default     = true
  description = "Whether to provision the traditional 3-Tier stack (EC2 + RDS in VPC)"
}

variable "enable_monitoring" {
  type        = bool
  default     = true
  description = "Whether to create CloudWatch alarms and metric monitoring"
}
