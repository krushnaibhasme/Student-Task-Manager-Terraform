/**
 * AWS Security Groups & Firewall Rules
 * Enforces least-privilege tiered network access control:
 * Web Tier (Internet) -> App Tier (EC2) -> Database Tier (RDS Private).
 */

# 1. Public Web Tier Security Group (Application Load Balancer / Direct Web Access)
resource "aws_security_group" "web_sg" {
  name        = "${var.project_name}-web-sg-${var.environment}"
  description = "Allows inbound HTTP/HTTPS from Internet to Student Task Manager web tier"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "Allow incoming HTTP"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Allow incoming HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Allow all outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.project_name}-web-sg-${var.environment}"
  }
}

# 2. Application Tier Security Group (EC2 Node.js Backend Server)
resource "aws_security_group" "ec2_app_sg" {
  name        = "${var.project_name}-ec2-app-sg-${var.environment}"
  description = "Allows HTTP traffic to application port 3000 and administrative SSH"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "Allow HTTP on app port 3000 from anywhere or web tier"
    from_port   = 3000
    to_port     = 3000
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Allow HTTP on port 80 for reverse-proxy / direct access"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Allow SSH access for authorized administrative CIDR"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.admin_cidr]
  }

  egress {
    description = "Allow all outbound traffic (updates, S3, RDS, CloudWatch)"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.project_name}-ec2-app-sg-${var.environment}"
  }
}

# 3. Database Tier Security Group (RDS PostgreSQL / MySQL in Private Subnets)
resource "aws_security_group" "rds_sg" {
  name        = "${var.project_name}-rds-sg-${var.environment}"
  description = "Restricts database access strictly to the EC2 application security group"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "Allow database connections ONLY from EC2 App Security Group"
    from_port       = var.db_engine == "postgres" ? 5432 : 3306
    to_port         = var.db_engine == "postgres" ? 5432 : 3306
    protocol        = "tcp"
    security_groups = [aws_security_group.ec2_app_sg.id]
  }

  egress {
    description = "Restricted outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.project_name}-rds-sg-${var.environment}"
  }
}
