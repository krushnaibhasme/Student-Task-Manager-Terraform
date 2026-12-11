/**
 * AWS Student Task Manager - Node.js Express Backend Server
 * Designed for deployment on AWS EC2, AWS Elastic Beanstalk, or AWS App Runner.
 * Serves the web frontend assets and provides the complete REST API for student tasks.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const ENVIRONMENT = process.env.ENVIRONMENT || 'prod';
const AWS_REGION = process.env.AWS_REGION || 'us-east-1';

// In-memory or database task collection
let tasks = [
  {
    id: "t101",
    title: "Complete Cloud Computing & IaC Assignment",
    course: "CS 401 - Cloud Architecture",
    category: "Assignment",
    dueDate: new Date(Date.now() + 86400000 * 2).toISOString(),
    priority: "High",
    status: "Pending",
    tags: ["aws", "terraform", "iac", "cloud"],
    description: "Write Terraform configuration for VPC, EC2, RDS, and S3.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "t102",
    title: "Prepare Final Year Project Presentation",
    course: "CS 402 - Capstone Project",
    category: "Project",
    dueDate: new Date(Date.now() + 86400000 * 5).toISOString(),
    priority: "High",
    status: "In Progress",
    tags: ["presentation", "viva", "slides"],
    description: "Prepare presentation slides and architecture diagrams for viva evaluation.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "t103",
    title: "Review Operating Systems & Linux Kernel",
    course: "CS 301 - Operating Systems",
    category: "Exam Prep",
    dueDate: new Date(Date.now() + 86400000 * 7).toISOString(),
    priority: "Medium",
    status: "Completed",
    tags: ["linux", "kernel", "scheduling"],
    description: "Revise process synchronization, virtual memory, and file systems.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files from application folder
const appDir = path.join(__dirname, '..');
app.use(express.static(appDir));

/* ==========================================================================
   REST API Endpoints
   ========================================================================== */

// 1. Health Check: GET /api/health
app.get('/api/health', (req, res) => {
  res.json({
    status: "ok",
    service: "Student Task Manager (AWS Backend)",
    environment: ENVIRONMENT,
    region: AWS_REGION,
    timestamp: new Date().toISOString(),
    storageConnected: true,
    activeTasks: tasks.length
  });
});

// 2. Demo Seed: POST /api/tasks/seed
app.post('/api/tasks/seed', (req, res) => {
  const sampleTasks = [
    {
      id: "demo-" + Date.now() + "-1",
      title: "Implement Dijkstra Shortest Path",
      course: "CS 201 - Data Structures & Algorithms",
      category: "Assignment",
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      priority: "High",
      status: "Pending",
      tags: ["graphs", "algorithms", "c++"],
      description: "Implement adjacency list representation and min-heap solver.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: "demo-" + Date.now() + "-2",
      title: "Design Relational Schema in 3NF",
      course: "CS 305 - Database Systems",
      category: "Lab Work",
      dueDate: new Date(Date.now() + 86400000 * 6).toISOString(),
      priority: "Medium",
      status: "In Progress",
      tags: ["sql", "normalization", "database"],
      description: "Normalize tables to Boyce-Codd normal form.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  tasks.push(...sampleTasks);
  res.status(201).json({
    success: true,
    message: `Successfully seeded ${sampleTasks.length} demo student tasks!`,
    tasks: sampleTasks
  });
});

// 3. List All Tasks: GET /api/tasks
app.get('/api/tasks', (req, res) => {
  const sorted = [...tasks].sort((a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0));
  res.json({
    success: true,
    count: sorted.length,
    tasks: sorted
  });
});

// 4. Create Task: POST /api/tasks
app.post('/api/tasks', (req, res) => {
  const { title, course, category, dueDate, priority, status, tags, description } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: "VALIDATION_ERROR", message: "Task title is required" });
  }
  if (!course || !course.trim()) {
    return res.status(400).json({ error: "VALIDATION_ERROR", message: "Course or subject name is required" });
  }

  const id = "task_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
  const now = new Date().toISOString();

  const newTask = {
    id,
    title: title.trim().slice(0, 150),
    course: course.trim().slice(0, 80),
    category: category || "Assignment",
    dueDate: dueDate ? new Date(dueDate).toISOString() : new Date(Date.now() + 86400000).toISOString(),
    priority: ["Low", "Medium", "High"].includes(priority) ? priority : "Medium",
    status: ["Pending", "In Progress", "Completed"].includes(status) ? status : "Pending",
    tags: Array.isArray(tags) ? tags.map(t => String(t).trim()).filter(Boolean) : [],
    description: description ? String(description).slice(0, 2000) : "",
    createdAt: now,
    updatedAt: now
  };

  tasks.push(newTask);
  res.status(201).json({
    success: true,
    message: "Student task created successfully",
    task: newTask
  });
});

// 5. Get Single Task: GET /api/tasks/:id
app.get('/api/tasks/:id', (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) {
    return res.status(404).json({ error: "NOT_FOUND", message: `Task ${req.params.id} not found` });
  }
  res.json({ success: true, task });
});

// 6. Update Task Status: PATCH /api/tasks/:id/status
app.patch('/api/tasks/:id/status', (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) {
    return res.status(404).json({ error: "NOT_FOUND", message: `Task ${req.params.id} not found` });
  }
  if (!["Pending", "In Progress", "Completed"].includes(req.body.status)) {
    return res.status(400).json({ error: "VALIDATION_ERROR", message: "Status must be Pending, In Progress, or Completed" });
  }
  task.status = req.body.status;
  task.updatedAt = new Date().toISOString();
  res.json({ success: true, message: "Status updated successfully", task });
});

// 7. Update Task: PUT /api/tasks/:id
app.put('/api/tasks/:id', (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) {
    return res.status(404).json({ error: "NOT_FOUND", message: `Task ${req.params.id} not found` });
  }

  const { title, course, category, dueDate, priority, status, tags, description } = req.body;
  if (title) task.title = title.trim().slice(0, 150);
  if (course) task.course = course.trim().slice(0, 80);
  if (category) task.category = category;
  if (dueDate) task.dueDate = new Date(dueDate).toISOString();
  if (priority && ["Low", "Medium", "High"].includes(priority)) task.priority = priority;
  if (status && ["Pending", "In Progress", "Completed"].includes(status)) task.status = status;
  if (Array.isArray(tags)) task.tags = tags.map(t => String(t).trim()).filter(Boolean);
  if (typeof description === 'string') task.description = description.slice(0, 2000);

  task.updatedAt = new Date().toISOString();
  res.json({ success: true, message: "Task updated successfully", task });
});

// 8. Delete Task: DELETE /api/tasks/:id
app.delete('/api/tasks/:id', (req, res) => {
  const index = tasks.findIndex(t => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: "NOT_FOUND", message: `Task ${req.params.id} not found` });
  }
  const deleted = tasks.splice(index, 1)[0];
  res.json({ success: true, message: "Task deleted successfully", id: deleted.id });
});

// Fallback to index.html for Single-Page Application routing
app.get('*', (req, res) => {
  const indexPath = path.join(appDir, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).send('Application index.html not found');
  }
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Student Task Manager AWS server listening at http://localhost:${PORT}`);
  });
}

module.exports = app;
