/**
 * AWS Serverless Architecture
 * Provisions Amazon DynamoDB (NoSQL task storage), AWS Lambda (compute engine),
 * and Amazon API Gateway HTTP API (REST routing).
 */

# 1. Amazon DynamoDB Table for Persistent NoSQL Student Tasks
resource "aws_dynamodb_table" "tasks_table" {
  count        = var.enable_serverless ? 1 : 0
  name         = "${var.project_name}-tasks-${var.environment}"
  billing_mode = "PAY_PER_REQUEST" # Free tier friendly on-demand capacity
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }

  attribute {
    name = "status"
    type = "S"
  }

  attribute {
    name = "course"
    type = "S"
  }

  # Global Secondary Index: Query tasks by status (e.g. Pending, Completed)
  global_secondary_index {
    name            = "StatusIndex"
    hash_key        = "status"
    projection_type = "ALL"
  }

  # Global Secondary Index: Query tasks by course
  global_secondary_index {
    name            = "CourseIndex"
    hash_key        = "course"
    projection_type = "ALL"
  }

  point_in_time_recovery {
    enabled = true
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name = "${var.project_name}-tasks-table-${var.environment}"
  }
}

# 2. Local Archive for Lambda Deployment Package
data "archive_file" "lambda_zip" {
  count       = var.enable_serverless ? 1 : 0
  type        = "zip"
  output_path = "${path.module}/lambda_payload.zip"

  source {
    content = <<-EOF
      const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
      const { DynamoDBDocumentClient, ScanCommand, PutCommand, GetCommand, DeleteCommand, UpdateCommand } = require("@aws-sdk/lib-dynamodb");

      const client = new DynamoDBClient({});
      const docClient = DynamoDBDocumentClient.from(client);
      const TABLE_NAME = process.env.TABLE_NAME;

      exports.handler = async (event) => {
        const path = event.rawPath || event.path || "";
        const method = event.requestContext?.http?.method || event.httpMethod || "GET";

        const headers = {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        };

        if (method === "OPTIONS") {
          return { statusCode: 204, headers };
        }

        try {
          if (path.endsWith("/health") && method === "GET") {
            return {
              statusCode: 200,
              headers,
              body: JSON.stringify({
                status: "ok",
                service: "AWS Lambda Student Task Manager",
                environment: process.env.ENVIRONMENT || "prod",
                timestamp: new Date().toISOString()
              })
            };
          }

          if (path.endsWith("/tasks") && method === "GET") {
            const result = await docClient.send(new ScanCommand({ TableName: TABLE_NAME }));
            return {
              statusCode: 200,
              headers,
              body: JSON.stringify({
                success: true,
                count: (result.Items || []).length,
                tasks: result.Items || []
              })
            };
          }

          if (path.endsWith("/tasks") && method === "POST") {
            const body = JSON.parse(event.body || "{}");
            const id = "task_" + Date.now();
            const now = new Date().toISOString();
            const task = {
              id,
              title: body.title || "Untitled",
              course: body.course || "General",
              category: body.category || "Assignment",
              dueDate: body.dueDate || now,
              priority: body.priority || "Medium",
              status: body.status || "Pending",
              tags: body.tags || [],
              description: body.description || "",
              createdAt: now,
              updatedAt: now
            };
            await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: task }));
            return {
              statusCode: 201,
              headers,
              body: JSON.stringify({ success: true, task })
            };
          }

          return {
            statusCode: 404,
            headers,
            body: JSON.stringify({ error: "NOT_FOUND", message: "Route not found" })
          };
        } catch (err) {
          return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: "INTERNAL_ERROR", message: err.message })
          };
        }
      };
    EOF
    filename = "index.js"
  }
}

# 3. AWS Lambda Function
resource "aws_lambda_function" "api_handler" {
  count            = var.enable_serverless ? 1 : 0
  filename         = data.archive_file.lambda_zip[0].output_path
  function_name    = "${var.project_name}-api-${var.environment}"
  role             = aws_iam_role.lambda_role[0].arn
  handler          = "index.handler"
  source_code_hash = data.archive_file.lambda_zip[0].output_base64sha256
  runtime          = "nodejs20.x"
  timeout          = 10
  memory_size      = 256

  environment {
    variables = {
      TABLE_NAME  = aws_dynamodb_table.tasks_table[0].name
      ENVIRONMENT = var.environment
    }
  }

  tags = {
    Name = "${var.project_name}-lambda-${var.environment}"
  }
}

# 4. Amazon API Gateway HTTP API
resource "aws_apigatewayv2_api" "http_api" {
  count         = var.enable_serverless ? 1 : 0
  name          = "${var.project_name}-http-api-${var.environment}"
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    allow_headers = ["Content-Type", "Authorization"]
    max_age       = 300
  }

  tags = {
    Name = "${var.project_name}-api-gateway-${var.environment}"
  }
}

# 5. API Gateway Integration with Lambda Function
resource "aws_apigatewayv2_integration" "lambda_integration" {
  count                  = var.enable_serverless ? 1 : 0
  api_id                 = aws_apigatewayv2_api.http_api[0].id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.api_handler[0].invoke_arn
  integration_method     = "POST"
  payload_format_version = "2.0"
}

# 6. Default Route forwarding all traffic to Lambda integration
resource "aws_apigatewayv2_route" "default_route" {
  count     = var.enable_serverless ? 1 : 0
  api_id    = aws_apigatewayv2_api.http_api[0].id
  route_key = "$default"
  target    = "integrations/${aws_apigatewayv2_integration.lambda_integration[0].id}"
}

# 7. Deployment Stage ($default with auto-deploy enabled)
resource "aws_apigatewayv2_stage" "default_stage" {
  count       = var.enable_serverless ? 1 : 0
  api_id      = aws_apigatewayv2_api.http_api[0].id
  name        = "$default"
  auto_deploy = true
}

# 8. Lambda Permission for API Gateway invocation
resource "aws_lambda_permission" "api_gateway_permission" {
  count         = var.enable_serverless ? 1 : 0
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api_handler[0].function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.http_api[0].execution_arn}/*/*"
}
