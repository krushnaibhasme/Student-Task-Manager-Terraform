/**
 * AWS Database - Amazon Relational Database Service (RDS)
 * Provisions a managed, encrypted database instance inside private VPC subnets.
 */

# 1. RDS DB Subnet Group across isolated private subnets
resource "aws_db_subnet_group" "rds_subnet_group" {
  count       = var.enable_ec2_rds ? 1 : 0
  name        = "${var.project_name}-rds-subnet-group-${var.environment}"
  description = "Private database subnet group across 2 Availability Zones"
  subnet_ids  = aws_subnet.private[*].id

  tags = {
    Name = "${var.project_name}-rds-subnet-group-${var.environment}"
  }
}

# 2. Amazon RDS Managed Database Instance (Free Tier Eligible)
resource "aws_db_instance" "database" {
  count                  = var.enable_ec2_rds ? 1 : 0
  identifier             = "${var.project_name}-db-${var.environment}"
  allocated_storage      = 20
  max_allocated_storage  = 50
  storage_type           = "gp3"
  engine                 = var.db_engine
  engine_version         = var.db_engine == "postgres" ? "15.7" : "8.0"
  instance_class         = var.db_instance_class
  db_name                = var.db_name
  username               = var.db_username
  password               = var.db_password
  db_subnet_group_name   = aws_db_subnet_group.rds_subnet_group[0].name
  vpc_security_group_ids = [aws_security_group.rds_sg.id]

  publicly_accessible = false
  skip_final_snapshot = true
  deletion_protection = false
  storage_encrypted   = true

  backup_retention_period = 7
  maintenance_window      = "Mon:03:00-Mon:04:00"
  backup_window           = "01:00-02:00"

  tags = {
    Name = "${var.project_name}-database-${var.environment}"
  }
}
