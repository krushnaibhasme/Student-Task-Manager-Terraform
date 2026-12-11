/**
 * Build Script for Cloudflare Worker Bundle
 * Reads index.html, style.css, and app.js and compiles them into worker.js
 */

const fs = require('fs');
const path = require('path');

const appDir = __dirname;
const htmlPath = path.join(appDir, 'index.html');
const cssPath = path.join(appDir, 'style.css');
const jsPath = path.join(appDir, 'app.js');
const workerOutputPath = path.join(appDir, 'worker.js');

console.log('Building serverless student task manager worker...');

const htmlContent = fs.readFileSync(htmlPath, 'utf8');
const cssContent = fs.readFileSync(cssPath, 'utf8');
const jsContent = fs.readFileSync(jsPath, 'utf8');

const workerTemplate = `/**
 * Cloudflare Worker: Serverless Student Task Management Application
 * Handles both the REST API (backed by Cloudflare Workers KV)
 * and serves the modern responsive single-page web application.
 *
 * Provisioned and managed automatically via Terraform.
 */

// Embedded frontend assets for zero-dependency edge delivery
const HTML_CONTENT = ${JSON.stringify(htmlContent)};
const CSS_CONTENT = ${JSON.stringify(cssContent)};
const JS_CONTENT = ${JSON.stringify(jsContent)};

// Demo starter tasks for beginner-friendly testing
const DEMO_TASKS = [
  {
    title: "Implement Red-Black Tree in C++",
    course: "CS 201 - Data Structures & Algorithms",
    category: "Assignment",
    description: "Build self-balancing binary search tree with rotation methods, insertion fixup, and deletion test suite.",
    dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    priority: "High",
    status: "Pending",
    tags: ["algorithms", "c++", "trees"]
  },
  {
    title: "Linear Algebra Midterm Prep: Eigenvalues",
    course: "MATH 240 - Linear Algebra",
    category: "Exam Prep",
    description: "Review chapters 5 & 6: characteristic polynomial, diagonalization, and orthogonal matrix transformations.",
    dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    priority: "High",
    status: "In Progress",
    tags: ["math", "eigenvalues", "exam"]
  },
  {
    title: "Design Relational Schema for E-Commerce",
    course: "CS 305 - Database Systems",
    category: "Lab Work",
    description: "Normalize tables to 3NF and BCNF. Provide ER diagram, indexing strategy, and SQL foreign keys.",
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    priority: "Medium",
    status: "Pending",
    tags: ["sql", "database", "normalization"]
  },
  {
    title: "Read Chapter 4: Edge Computing & Serverless",
    course: "CS 420 - Cloud Computing Architecture",
    category: "Reading",
    description: "Summarize latency benefits of Cloudflare Workers and globally distributed KV stores over traditional origins.",
    dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    priority: "Low",
    status: "Completed",
    tags: ["cloud", "serverless", "reading"]
  }
];

// Helper: Standard CORS and JSON response headers
function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      ...extraHeaders
    }
  });
}

function handleCorsPreflight() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400"
    }
  });
}

export default {
  /**
   * Main fetch event dispatcher
   * @param {Request} request
   * @param {object} env - Contains Cloudflare KV binding (STUDENT_TASKS_KV)
   * @param {object} ctx - Execution context
   */
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method;

    // Handle CORS preflight options
    if (method === "OPTIONS") {
      return handleCorsPreflight();
    }

    try {
      // -------------------------------------------------------------
      // Static Frontend Asset Routing
      // -------------------------------------------------------------
      if (pathname === "/" || pathname === "/index.html") {
        return new Response(HTML_CONTENT, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "public, max-age=60"
          }
        });
      }

      if (pathname === "/style.css") {
        return new Response(CSS_CONTENT, {
          status: 200,
          headers: {
            "Content-Type": "text/css; charset=utf-8",
            "Cache-Control": "public, max-age=300"
          }
        });
      }

      if (pathname === "/app.js") {
        return new Response(JS_CONTENT, {
          status: 200,
          headers: {
            "Content-Type": "application/javascript; charset=utf-8",
            "Cache-Control": "public, max-age=300"
          }
        });
      }

      if (pathname === "/favicon.ico") {
        return new Response(null, { status: 204 });
      }

      // -------------------------------------------------------------
      // REST API Routes (/api/*)
      // -------------------------------------------------------------
      if (pathname.startsWith("/api/")) {
        // Ensure KV binding is available
        if (!env.STUDENT_TASKS_KV) {
          return jsonResponse({
            error: "KV_BINDING_MISSING",
            message: "Cloudflare KV namespace STUDENT_TASKS_KV is not bound to this Worker. Ensure Terraform has provisioned the KV namespace binding."
          }, 500);
        }

        // 1. Health Check: GET /api/health
        if (pathname === "/api/health" && method === "GET") {
          return jsonResponse({
            status: "ok",
            timestamp: new Date().toISOString(),
            colo: request.cf?.colo || "EDGE",
            country: request.cf?.country || "UNKNOWN",
            environment: env.ENVIRONMENT || "prod",
            kvConnected: true
          });
        }

        // 2. Demo Seed: POST /api/tasks/seed
        if (pathname === "/api/tasks/seed" && method === "POST") {
          const seeded = [];
          for (const item of DEMO_TASKS) {
            const id = crypto.randomUUID();
            const now = new Date().toISOString();
            const task = {
              id,
              ...item,
              createdAt: now,
              updatedAt: now
            };
            await env.STUDENT_TASKS_KV.put(\`task:\${id}\`, JSON.stringify(task));
            seeded.push(task);
          }
          return jsonResponse({
            success: true,
            message: \`Successfully populated \${seeded.length} demo student tasks in Cloudflare KV!\`,
            tasks: seeded
          }, 201);
        }

        // 3. List Tasks: GET /api/tasks
        if (pathname === "/api/tasks" && method === "GET") {
          const list = await env.STUDENT_TASKS_KV.list({ prefix: "task:", limit: 1000 });
          const keys = list.keys || [];

          // Fetch all tasks in parallel from Cloudflare KV
          const tasks = await Promise.all(
            keys.map(async (key) => {
              try {
                return await env.STUDENT_TASKS_KV.get(key.name, { type: "json" });
              } catch (e) {
                return null;
              }
            })
          );

          // Clean nulls and sort by dueDate soonest
          const validTasks = tasks
            .filter(Boolean)
            .sort((a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0));

          return jsonResponse({
            success: true,
            count: validTasks.length,
            tasks: validTasks
          });
        }

        // 4. Create Task: POST /api/tasks
        if (pathname === "/api/tasks" && method === "POST") {
          let body;
          try {
            body = await request.json();
          } catch (e) {
            return jsonResponse({ error: "INVALID_JSON", message: "Malformed JSON payload in request body" }, 400);
          }

          if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
            return jsonResponse({ error: "VALIDATION_ERROR", message: "Task title is required" }, 400);
          }
          if (!body.course || typeof body.course !== "string" || !body.course.trim()) {
            return jsonResponse({ error: "VALIDATION_ERROR", message: "Course or subject name is required" }, 400);
          }

          const id = crypto.randomUUID();
          const now = new Date().toISOString();
          const newTask = {
            id,
            title: body.title.trim().slice(0, 150),
            course: body.course.trim().slice(0, 80),
            category: body.category || "Assignment",
            dueDate: body.dueDate ? new Date(body.dueDate).toISOString() : new Date(Date.now() + 86400000).toISOString(),
            priority: ["Low", "Medium", "High"].includes(body.priority) ? body.priority : "Medium",
            status: ["Pending", "In Progress", "Completed"].includes(body.status) ? body.status : "Pending",
            tags: Array.isArray(body.tags) ? body.tags.map(t => String(t).trim()).filter(Boolean) : [],
            description: body.description ? String(body.description).slice(0, 2000) : "",
            createdAt: now,
            updatedAt: now
          };

          await env.STUDENT_TASKS_KV.put(\`task:\${id}\`, JSON.stringify(newTask));

          return jsonResponse({
            success: true,
            message: "Student task created successfully",
            task: newTask
          }, 201);
        }

        // 5. Individual Task Routes: /api/tasks/:id
        const taskMatch = pathname.match(/^\\/api\\/tasks\\/([a-zA-Z0-9_-]+)(\\/status)?$/);
        if (taskMatch) {
          const taskId = taskMatch[1];
          const isStatusSubRoute = taskMatch[2] === "/status";
          const kvKey = \`task:\${taskId}\`;

          // Check if task exists in KV
          const existing = await env.STUDENT_TASKS_KV.get(kvKey, { type: "json" });
          if (!existing) {
            return jsonResponse({ error: "NOT_FOUND", message: \`Task with ID '\${taskId}' not found\` }, 404);
          }

          // GET /api/tasks/:id
          if (method === "GET") {
            return jsonResponse({ success: true, task: existing });
          }

          // DELETE /api/tasks/:id
          if (method === "DELETE") {
            await env.STUDENT_TASKS_KV.delete(kvKey);
            return jsonResponse({
              success: true,
              message: "Task successfully deleted from Cloudflare Workers KV",
              id: taskId
            });
          }

          // PATCH /api/tasks/:id/status
          if (method === "PATCH" && isStatusSubRoute) {
            let body;
            try {
              body = await request.json();
            } catch (e) {
              return jsonResponse({ error: "INVALID_JSON", message: "Malformed JSON payload" }, 400);
            }

            if (!["Pending", "In Progress", "Completed"].includes(body.status)) {
              return jsonResponse({ error: "VALIDATION_ERROR", message: "Status must be Pending, In Progress, or Completed" }, 400);
            }

            existing.status = body.status;
            existing.updatedAt = new Date().toISOString();
            await env.STUDENT_TASKS_KV.put(kvKey, JSON.stringify(existing));

            return jsonResponse({
              success: true,
              message: "Task status updated successfully",
              task: existing
            });
          }

          // PUT /api/tasks/:id (Full or partial edit)
          if (method === "PUT") {
            let body;
            try {
              body = await request.json();
            } catch (e) {
              return jsonResponse({ error: "INVALID_JSON", message: "Malformed JSON payload" }, 400);
            }

            if (body.title && typeof body.title === "string") {
              existing.title = body.title.trim().slice(0, 150);
            }
            if (body.course && typeof body.course === "string") {
              existing.course = body.course.trim().slice(0, 80);
            }
            if (body.category) existing.category = body.category;
            if (body.dueDate) {
              existing.dueDate = new Date(body.dueDate).toISOString();
            }
            if (body.priority && ["Low", "Medium", "High"].includes(body.priority)) {
              existing.priority = body.priority;
            }
            if (body.status && ["Pending", "In Progress", "Completed"].includes(body.status)) {
              existing.status = body.status;
            }
            if (Array.isArray(body.tags)) {
              existing.tags = body.tags.map(t => String(t).trim()).filter(Boolean);
            }
            if (typeof body.description === "string") {
              existing.description = body.description.slice(0, 2000);
            }

            existing.updatedAt = new Date().toISOString();
            await env.STUDENT_TASKS_KV.put(kvKey, JSON.stringify(existing));

            return jsonResponse({
              success: true,
              message: "Task updated successfully",
              task: existing
            });
          }
        }

        // Unrecognized API route
        return jsonResponse({ error: "ROUTE_NOT_FOUND", message: \`API endpoint \${pathname} does not exist\` }, 404);
      }

      // Default fallback for any non-API route is the single-page frontend
      return new Response(HTML_CONTENT, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" }
      });
    } catch (err) {
      return jsonResponse({
        error: "INTERNAL_SERVER_ERROR",
        message: err.message || "An unexpected error occurred at the edge worker"
      }, 500);
    }
  }
};
`;

fs.writeFileSync(workerOutputPath, workerTemplate, 'utf8');
console.log('Successfully generated application/worker.js');
