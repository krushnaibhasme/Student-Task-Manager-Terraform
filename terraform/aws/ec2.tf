/**
 * AWS Compute - Amazon Elastic Compute Cloud (EC2)
 * Provisions a hardened EC2 instance hosting the Student Task Management application.
 * Bootstrapped automatically using cloud-init User Data.
 */

# Lookup latest official Amazon Linux 2023 AMI
data "aws_ami" "amazon_linux_2023" {
  most_recent = true
  owners      = ["amazon"]

  filter {
    name   = "name"
    values = ["al2023-ami-2023.*-x86_64"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

# EC2 Instance in Public Subnet
resource "aws_instance" "app_server" {
  count                       = var.enable_ec2_rds ? 1 : 0
  ami                         = data.aws_ami.amazon_linux_2023.id
  instance_type               = var.instance_type
  subnet_id                   = aws_subnet.public[0].id
  vpc_security_group_ids      = [aws_security_group.ec2_app_sg.id]
  iam_instance_profile        = aws_iam_instance_profile.ec2_profile.name
  key_name                    = var.key_name
  associate_public_ip_address = true

  root_block_device {
    volume_size           = 20
    volume_type           = "gp3"
    encrypted             = true
    delete_on_termination = true
  }

  user_data = <<-EOF
              #!/bin/bash
              set -ex

              echo "--- Initializing Student Task Manager Application Server ---"
              dnf update -y
              dnf install -y git

              # Install Node.js 20 LTS
              curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
              dnf install -y nodejs

              # Verify installations
              node --version
              npm --version

              # Create application directory
              mkdir -p /opt/student-task-manager
              cd /opt/student-task-manager

              # Create environment configuration
              cat << 'EOCFG' > /opt/student-task-manager/.env
              PORT=3000
              NODE_ENV=production
              PROJECT_NAME=${var.project_name}
              ENVIRONMENT=${var.environment}
              AWS_REGION=${var.aws_region}
              S3_BUCKET=${aws_s3_bucket.app_storage.id}
              DB_HOST=${var.enable_ec2_rds ? aws_db_instance.database[0].address : "localhost"}
              DB_PORT=${var.db_engine == "postgres" ? "5432" : "3306"}
              DB_NAME=${var.db_name}
              DB_USER=${var.db_username}
              EOCFG

              # Create standalone lightweight Node.js server script
              cat << 'EOSVR' > /opt/student-task-manager/server.js
              const http = require('http');
              const url = require('url');
              const fs = require('fs');
              const path = require('path');

              const PORT = process.env.PORT || 3000;
              let tasks = [
                {
                  id: "1",
                  title: "Submit Cloud Computing & IaC Report",
                  course: "CS 401 - Cloud Architecture",
                  category: "Project",
                  dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
                  priority: "High",
                  status: "Pending",
                  tags: ["cloud", "aws", "terraform"],
                  description: "Complete Terraform IaC infrastructure and verify EC2, S3, RDS deployment.",
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString()
                }
              ];

              const server = http.createServer((req, res) => {
                const parsedUrl = url.parse(req.url, true);
                const { pathname } = parsedUrl;
                const method = req.method;

                res.setHeader('Access-Control-Allow-Origin', '*');
                res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
                res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

                if (method === 'OPTIONS') {
                  res.writeHead(204);
                  res.end();
                  return;
                }

                if (pathname === '/api/health') {
                  res.writeHead(200, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({
                    status: "ok",
                    service: "Student Task Manager (AWS EC2 Tier)",
                    environment: process.env.ENVIRONMENT || "prod",
                    region: process.env.AWS_REGION || "us-east-1",
                    timestamp: new Date().toISOString()
                  }));
                  return;
                }

                if (pathname === '/api/tasks' && method === 'GET') {
                  res.writeHead(200, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ success: true, count: tasks.length, tasks }));
                  return;
                }

                if (pathname === '/api/tasks' && method === 'POST') {
                  let body = '';
                  req.on('data', chunk => { body += chunk; });
                  req.on('end', () => {
                    try {
                      const data = JSON.parse(body);
                      const newTask = {
                        id: String(Date.now()),
                        title: data.title || "Untitled Task",
                        course: data.course || "General",
                        category: data.category || "Assignment",
                        dueDate: data.dueDate || new Date().toISOString(),
                        priority: data.priority || "Medium",
                        status: data.status || "Pending",
                        tags: data.tags || [],
                        description: data.description || "",
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                      };
                      tasks.push(newTask);
                      res.writeHead(201, { 'Content-Type': 'application/json' });
                      res.end(JSON.stringify({ success: true, task: newTask }));
                    } catch (e) {
                      res.writeHead(400, { 'Content-Type': 'application/json' });
                      res.end(JSON.stringify({ error: "Invalid JSON" }));
                    }
                  });
                  return;
                }

                const taskMatch = pathname.match(/^\/api\/tasks\/([a-zA-Z0-9_-]+)/);
                if (taskMatch) {
                  const taskId = taskMatch[1];
                  const index = tasks.findIndex(t => t.id === taskId);

                  if (index === -1) {
                    res.writeHead(404, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: "NOT_FOUND", message: "Task not found" }));
                    return;
                  }

                  if (method === 'GET') {
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ success: true, task: tasks[index] }));
                    return;
                  }

                  if (method === 'DELETE') {
                    tasks.splice(index, 1);
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ success: true, message: "Task deleted successfully" }));
                    return;
                  }
                }

                // Default HTML status page
                res.writeHead(200, { 'Content-Type': 'text/html' });
                res.end(`
                  <!DOCTYPE html>
                  <html>
                  <head><title>Student Task Manager | AWS EC2</title></head>
                  <body style="font-family:sans-serif; text-align:center; padding:50px;">
                    <h1>Student Task Manager Application Server</h1>
                    <p>Successfully running on AWS EC2 inside VPC (${var.environment})</p>
                    <p><a href="/api/health">Check /api/health</a> | <a href="/api/tasks">Check /api/tasks</a></p>
                  </body>
                  </html>
                `);
              });

              server.listen(PORT, '0.0.0.0', () => {
                console.log('Server running on port ' + PORT);
              });
              EOSVR

              # Create systemd service for automatic process management
              cat << 'EOSVC' > /etc/systemd/system/student-task-manager.service
              [Unit]
              Description=Student Task Manager Node.js Server
              After=network.target

              [Service]
              Type=simple
              User=root
              WorkingDirectory=/opt/student-task-manager
              ExecStart=/usr/bin/node /opt/student-task-manager/server.js
              Restart=always
              RestartSec=10
              StandardOutput=syslog
              StandardError=syslog
              SyslogIdentifier=student-task-manager

              [Install]
              WantedBy=multi-user.target
              EOSVC

              systemctl daemon-reload
              systemctl enable student-task-manager.service
              systemctl start student-task-manager.service

              echo "--- Bootstrap Completed Successfully ---"
              EOF

  tags = {
    Name = "${var.project_name}-ec2-server-${var.environment}"
  }
}
