/**
 * Student Task Manager - Client-Side Application
 * Connected to Cloudflare Workers & Workers KV REST API
 */

(function () {
  'use strict';

  // API Configuration
  const API_BASE = '/api';

  // Application State
  const state = {
    tasks: [],
    loading: false,
    filters: {
      status: 'all',
      course: 'all',
      priority: 'all',
      search: '',
      sortBy: 'dueDateAsc',
    },
    editingTaskId: null,
    deletingTaskId: null,
  };

  // DOM Elements
  const elements = {
    edgeStatusPill: document.getElementById('edgeStatusPill'),
    edgeStatusText: document.getElementById('edgeStatusText'),
    seedBtn: document.getElementById('seedBtn'),
    openAddModalBtn: document.getElementById('openAddModalBtn'),
    emptyAddBtn: document.getElementById('emptyAddBtn'),

    // Stats
    statTotal: document.getElementById('statTotal'),
    statPending: document.getElementById('statPending'),
    statInProgress: document.getElementById('statInProgress'),
    statCompleted: document.getElementById('statCompleted'),
    completionRate: document.getElementById('completionRate'),

    // Search and Filters
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    statusFilterGroup: document.getElementById('statusFilterGroup'),
    courseFilter: document.getElementById('courseFilter'),
    priorityFilter: document.getElementById('priorityFilter'),
    sortBy: document.getElementById('sortBy'),
    filterSummaryBar: document.getElementById('filterSummaryBar'),
    filterSummaryText: document.getElementById('filterSummaryText'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),

    // List & Grid
    loadingIndicator: document.getElementById('loadingIndicator'),
    emptyState: document.getElementById('emptyState'),
    emptyTitle: document.getElementById('emptyTitle'),
    emptyMessage: document.getElementById('emptyMessage'),
    tasksGrid: document.getElementById('tasksGrid'),

    // Task Modal
    taskModalOverlay: document.getElementById('taskModalOverlay'),
    modalTitle: document.getElementById('modalTitle'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    cancelModalBtn: document.getElementById('cancelModalBtn'),
    taskForm: document.getElementById('taskForm'),
    taskId: document.getElementById('taskId'),
    taskTitle: document.getElementById('taskTitle'),
    taskCourse: document.getElementById('taskCourse'),
    taskCategory: document.getElementById('taskCategory'),
    taskDueDate: document.getElementById('taskDueDate'),
    taskPriority: document.getElementById('taskPriority'),
    taskStatus: document.getElementById('taskStatus'),
    taskTags: document.getElementById('taskTags'),
    taskDescription: document.getElementById('taskDescription'),
    saveTaskBtn: document.getElementById('saveTaskBtn'),
    saveSpinner: document.getElementById('saveSpinner'),
    saveBtnText: document.getElementById('saveBtnText'),
    titleError: document.getElementById('titleError'),
    courseError: document.getElementById('courseError'),
    dueDateError: document.getElementById('dueDateError'),

    // Delete Modal
    deleteModalOverlay: document.getElementById('deleteModalOverlay'),
    deleteTaskTitle: document.getElementById('deleteTaskTitle'),
    closeDeleteModalBtn: document.getElementById('closeDeleteModalBtn'),
    cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
    confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),

    // Toasts
    toastContainer: document.getElementById('toastContainer'),
  };

  /* ==========================================================================
     Initialization & Health Check
     ========================================================================== */
  async function init() {
    setupEventListeners();
    await checkEdgeHealth();
    await loadTasks();
  }

  async function checkEdgeHealth() {
    try {
      const response = await fetch(`${API_BASE}/health`);
      if (response.ok) {
        const data = await response.json();
        elements.edgeStatusPill.classList.remove('error');
        elements.edgeStatusPill.classList.add('connected');
        elements.edgeStatusText.textContent = `Edge Active (${data.colo || 'Cloudflare'})`;
      } else {
        throw new Error('Health check returned non-200');
      }
    } catch (err) {
      elements.edgeStatusPill.classList.add('error');
      elements.edgeStatusText.textContent = 'Edge Disconnected';
      console.warn('Edge health check failed:', err);
    }
  }

  /* ==========================================================================
     API Calls
     ========================================================================== */
  async function loadTasks() {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/tasks`);
      if (!response.ok) throw new Error('Failed to load tasks');
      const data = await response.json();
      state.tasks = Array.isArray(data.tasks) ? data.tasks : [];
      updateCourseOptions();
      updateStats();
      renderTasks();
    } catch (err) {
      console.error('Error fetching tasks:', err);
      showToast('Error loading tasks from Cloudflare KV', 'error');
      state.tasks = [];
      renderTasks();
    } finally {
      setLoading(false);
    }
  }

  async function createTask(taskData) {
    const response = await fetch(`${API_BASE}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskData),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create task');
    }
    return response.json();
  }

  async function updateTask(id, taskData) {
    const response = await fetch(`${API_BASE}/tasks/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskData),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update task');
    }
    return response.json();
  }

  async function patchTaskStatus(id, newStatus) {
    const response = await fetch(`${API_BASE}/tasks/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    if (!response.ok) throw new Error('Failed to update status');
    return response.json();
  }

  async function deleteTask(id) {
    const response = await fetch(`${API_BASE}/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete task');
    return response.json();
  }

  async function seedTasks() {
    try {
      showToast('Generating demo student tasks...', 'info');
      const response = await fetch(`${API_BASE}/tasks/seed`, { method: 'POST' });
      if (!response.ok) throw new Error('Failed to load demo tasks');
      const result = await response.json();
      showToast(result.message || 'Demo tasks successfully created!', 'success');
      await loadTasks();
    } catch (err) {
      showToast('Error seeding demo tasks', 'error');
      console.error(err);
    }
  }

  /* ==========================================================================
     UI Rendering
     ========================================================================== */
  function setLoading(isLoading) {
    state.loading = isLoading;
    if (isLoading) {
      elements.loadingIndicator.style.display = 'flex';
      elements.emptyState.style.display = 'none';
      elements.tasksGrid.style.display = 'none';
    } else {
      elements.loadingIndicator.style.display = 'none';
      elements.tasksGrid.style.display = 'grid';
    }
  }

  function updateStats() {
    const total = state.tasks.length;
    const pending = state.tasks.filter((t) => t.status === 'Pending').length;
    const inProgress = state.tasks.filter((t) => t.status === 'In Progress').length;
    const completed = state.tasks.filter((t) => t.status === 'Completed').length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    elements.statTotal.textContent = total;
    elements.statPending.textContent = pending;
    elements.statInProgress.textContent = inProgress;
    elements.statCompleted.textContent = completed;
    elements.completionRate.textContent = `${rate}%`;
  }

  function updateCourseOptions() {
    const courses = Array.from(new Set(state.tasks.map((t) => t.course).filter(Boolean))).sort();
    const currentSelection = elements.courseFilter.value;

    elements.courseFilter.innerHTML = '<option value="all">All Courses</option>';
    courses.forEach((course) => {
      const opt = document.createElement('option');
      opt.value = course;
      opt.textContent = course;
      if (course === currentSelection) opt.selected = true;
      elements.courseFilter.appendChild(opt);
    });
  }

  function getFilteredAndSortedTasks() {
    let result = [...state.tasks];

    // Status filter
    if (state.filters.status !== 'all') {
      result = result.filter((t) => t.status === state.filters.status);
    }

    // Course filter
    if (state.filters.course !== 'all') {
      result = result.filter((t) => t.course === state.filters.course);
    }

    // Priority filter
    if (state.filters.priority !== 'all') {
      result = result.filter((t) => t.priority === state.filters.priority);
    }

    // Search text filter
    if (state.filters.search.trim()) {
      const q = state.filters.search.toLowerCase().trim();
      result = result.filter((t) => {
        const titleMatch = (t.title || '').toLowerCase().includes(q);
        const courseMatch = (t.course || '').toLowerCase().includes(q);
        const descMatch = (t.description || '').toLowerCase().includes(q);
        const categoryMatch = (t.category || '').toLowerCase().includes(q);
        const tagsMatch = Array.isArray(t.tags) && t.tags.some((tag) => tag.toLowerCase().includes(q));
        return titleMatch || courseMatch || descMatch || categoryMatch || tagsMatch;
      });
    }

    // Sorting
    result.sort((a, b) => {
      switch (state.filters.sortBy) {
        case 'dueDateAsc':
          return new Date(a.dueDate || 0) - new Date(b.dueDate || 0);
        case 'dueDateDesc':
          return new Date(b.dueDate || 0) - new Date(a.dueDate || 0);
        case 'priority': {
          const map = { High: 3, Medium: 2, Low: 1 };
          return (map[b.priority] || 0) - (map[a.priority] || 0);
        }
        case 'createdDesc':
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        case 'titleAsc':
          return (a.title || '').localeCompare(b.title || '');
        default:
          return 0;
      }
    });

    return result;
  }

  function renderTasks() {
    const filteredTasks = getFilteredAndSortedTasks();
    const isFiltered =
      state.filters.status !== 'all' ||
      state.filters.course !== 'all' ||
      state.filters.priority !== 'all' ||
      state.filters.search.trim() !== '';

    // Manage filter summary bar
    if (isFiltered) {
      elements.filterSummaryBar.style.display = 'flex';
      elements.filterSummaryText.textContent = `Showing ${filteredTasks.length} of ${state.tasks.length} tasks matching current filters`;
    } else {
      elements.filterSummaryBar.style.display = 'none';
    }

    // Handle empty display
    if (filteredTasks.length === 0) {
      elements.tasksGrid.innerHTML = '';
      elements.emptyState.style.display = 'flex';
      if (isFiltered) {
        elements.emptyTitle.textContent = 'No matching tasks';
        elements.emptyMessage.textContent = 'Try adjusting your search query, status, or course filters.';
        elements.emptyAddBtn.style.display = 'none';
      } else {
        elements.emptyTitle.textContent = 'No tasks yet';
        elements.emptyMessage.textContent = 'Get organized! Add your first assignment, project, or exam prep task.';
        elements.emptyAddBtn.style.display = 'inline-flex';
      }
      return;
    }

    elements.emptyState.style.display = 'none';
    elements.tasksGrid.innerHTML = filteredTasks.map((task) => createTaskCardHtml(task)).join('');

    // Attach event listeners to card actions
    filteredTasks.forEach((task) => {
      // Checkbox status toggle
      const checkbox = document.getElementById(`check-${task.id}`);
      if (checkbox) {
        checkbox.addEventListener('change', async () => {
          const newStatus = checkbox.checked ? 'Completed' : 'Pending';
          try {
            await patchTaskStatus(task.id, newStatus);
            task.status = newStatus;
            updateStats();
            renderTasks();
            showToast(`Task marked as ${newStatus}`, 'success');
          } catch (err) {
            checkbox.checked = !checkbox.checked;
            showToast('Failed to update status', 'error');
          }
        });
      }

      // Edit Button
      const editBtn = document.getElementById(`edit-${task.id}`);
      if (editBtn) {
        editBtn.addEventListener('click', () => openEditModal(task));
      }

      // Delete Button
      const deleteBtn = document.getElementById(`del-${task.id}`);
      if (deleteBtn) {
        deleteBtn.addEventListener('click', () => openDeleteModal(task));
      }
    });
  }

  function createTaskCardHtml(task) {
    const isCompleted = task.status === 'Completed';
    const priorityClass = `priority-${(task.priority || 'Medium').toLowerCase()}`;
    const dueInfo = formatDueDate(task.dueDate);

    const tagsHtml = Array.isArray(task.tags) && task.tags.length > 0
      ? `<div class="card-tags">${task.tags.map((t) => `<span class="tag-chip">#${escapeHtml(t.trim())}</span>`).join('')}</div>`
      : '';

    const descriptionHtml = task.description
      ? `<p class="task-description">${escapeHtml(task.description)}</p>`
      : '';

    const categoryHtml = task.category
      ? `<span class="category-badge">${escapeHtml(task.category)}</span>`
      : '';

    return `
      <article class="task-card ${isCompleted ? 'completed' : ''}" data-id="${task.id}">
        <div class="card-top">
          <div class="card-top-left">
            <span class="course-badge">${escapeHtml(task.course || 'General')}</span>
            ${categoryHtml}
          </div>
          <span class="priority-pill ${priorityClass}">${escapeHtml(task.priority || 'Medium')}</span>
        </div>

        <div class="card-body">
          <div class="task-title-row">
            <input type="checkbox" class="task-checkbox" id="check-${task.id}" ${isCompleted ? 'checked' : ''} title="Mark as ${isCompleted ? 'Pending' : 'Completed'}">
            <h3 class="task-title">${escapeHtml(task.title)}</h3>
          </div>
          ${descriptionHtml}
          ${tagsHtml}
        </div>

        <div class="card-footer">
          <span class="due-date-pill ${dueInfo.className}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            ${dueInfo.text}
          </span>

          <div class="card-actions">
            <button type="button" class="action-icon-btn" id="edit-${task.id}" title="Edit task" aria-label="Edit task">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 20h9"/>
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
              </svg>
            </button>
            <button type="button" class="action-icon-btn delete-btn" id="del-${task.id}" title="Delete task" aria-label="Delete task">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  /* ==========================================================================
     Date & Helper Functions
     ========================================================================== */
  function formatDueDate(isoString) {
    if (!isoString) return { text: 'No due date', className: '' };
    const due = new Date(isoString);
    if (isNaN(due.getTime())) return { text: 'Invalid date', className: '' };

    const now = new Date();
    const diffMs = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    const formattedDate = due.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    if (diffMs < 0) {
      return { text: `Overdue (${formattedDate})`, className: 'overdue' };
    } else if (diffDays === 0) {
      return { text: `Due Today (${formattedDate})`, className: 'due-today' };
    } else if (diffDays === 1) {
      return { text: `Due Tomorrow`, className: 'due-today' };
    } else if (diffDays <= 3) {
      return { text: `In ${diffDays} days (${formattedDate})`, className: '' };
    } else {
      return { text: formattedDate, className: '' };
    }
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 250);
    }, 3500);
  }

  /* ==========================================================================
     Modal Handlers
     ========================================================================== */
  function openAddModal() {
    state.editingTaskId = null;
    elements.modalTitle.textContent = 'Add New Student Task';
    elements.saveBtnText.textContent = 'Create Task';
    elements.taskForm.reset();
    elements.taskId.value = '';
    clearFormErrors();

    // Default due date: tomorrow at 23:59
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(23, 59, 0, 0);
    const tzOffset = tomorrow.getTimezoneOffset() * 60000;
    const localIso = new Date(tomorrow.getTime() - tzOffset).toISOString().slice(0, 16);
    elements.taskDueDate.value = localIso;

    elements.taskModalOverlay.classList.add('active');
    elements.taskModalOverlay.setAttribute('aria-hidden', 'false');
    elements.taskTitle.focus();
  }

  function openEditModal(task) {
    state.editingTaskId = task.id;
    elements.modalTitle.textContent = 'Edit Student Task';
    elements.saveBtnText.textContent = 'Save Changes';
    clearFormErrors();

    elements.taskId.value = task.id;
    elements.taskTitle.value = task.title || '';
    elements.taskCourse.value = task.course || '';
    elements.taskCategory.value = task.category || 'Assignment';
    elements.taskPriority.value = task.priority || 'Medium';
    elements.taskStatus.value = task.status || 'Pending';
    elements.taskTags.value = Array.isArray(task.tags) ? task.tags.join(', ') : '';
    elements.taskDescription.value = task.description || '';

    if (task.dueDate) {
      try {
        const d = new Date(task.dueDate);
        const tzOffset = d.getTimezoneOffset() * 60000;
        elements.taskDueDate.value = new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
      } catch (e) {
        elements.taskDueDate.value = '';
      }
    } else {
      elements.taskDueDate.value = '';
    }

    elements.taskModalOverlay.classList.add('active');
    elements.taskModalOverlay.setAttribute('aria-hidden', 'false');
    elements.taskTitle.focus();
  }

  function closeTaskModal() {
    elements.taskModalOverlay.classList.remove('active');
    elements.taskModalOverlay.setAttribute('aria-hidden', 'true');
    state.editingTaskId = null;
  }

  function openDeleteModal(task) {
    state.deletingTaskId = task.id;
    elements.deleteTaskTitle.textContent = task.title;
    elements.deleteModalOverlay.classList.add('active');
    elements.deleteModalOverlay.setAttribute('aria-hidden', 'false');
  }

  function closeDeleteModal() {
    elements.deleteModalOverlay.classList.remove('active');
    elements.deleteModalOverlay.setAttribute('aria-hidden', 'true');
    state.deletingTaskId = null;
  }

  function clearFormErrors() {
    elements.titleError.textContent = '';
    elements.courseError.textContent = '';
    elements.dueDateError.textContent = '';
  }

  function validateForm() {
    clearFormErrors();
    let isValid = true;

    if (!elements.taskTitle.value.trim()) {
      elements.titleError.textContent = 'Task title is required.';
      isValid = false;
    }

    if (!elements.taskCourse.value.trim()) {
      elements.courseError.textContent = 'Course or subject is required.';
      isValid = false;
    }

    if (!elements.taskDueDate.value) {
      elements.dueDateError.textContent = 'Due date and time are required.';
      isValid = false;
    }

    return isValid;
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const rawTags = elements.taskTags.value
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const taskPayload = {
      title: elements.taskTitle.value.trim(),
      course: elements.taskCourse.value.trim(),
      category: elements.taskCategory.value,
      dueDate: new Date(elements.taskDueDate.value).toISOString(),
      priority: elements.taskPriority.value,
      status: elements.taskStatus.value,
      tags: rawTags,
      description: elements.taskDescription.value.trim(),
    };

    elements.saveSpinner.style.display = 'inline-block';
    elements.saveTaskBtn.disabled = true;

    try {
      if (state.editingTaskId) {
        await updateTask(state.editingTaskId, taskPayload);
        showToast('Task updated successfully!', 'success');
      } else {
        await createTask(taskPayload);
        showToast('Task created successfully!', 'success');
      }
      closeTaskModal();
      await loadTasks();
    } catch (err) {
      showToast(err.message || 'Error saving task', 'error');
    } finally {
      elements.saveSpinner.style.display = 'none';
      elements.saveTaskBtn.disabled = false;
    }
  }

  async function handleConfirmDelete() {
    if (!state.deletingTaskId) return;

    elements.confirmDeleteBtn.disabled = true;
    try {
      await deleteTask(state.deletingTaskId);
      showToast('Task removed from Cloudflare KV', 'success');
      closeDeleteModal();
      await loadTasks();
    } catch (err) {
      showToast('Failed to delete task', 'error');
    } finally {
      elements.confirmDeleteBtn.disabled = false;
    }
  }

  /* ==========================================================================
     Event Listeners Setup
     ========================================================================== */
  function setupEventListeners() {
    // Header actions
    elements.openAddModalBtn.addEventListener('click', openAddModal);
    elements.emptyAddBtn.addEventListener('click', openAddModal);
    elements.seedBtn.addEventListener('click', seedTasks);

    // Modal close triggers
    elements.closeModalBtn.addEventListener('click', closeTaskModal);
    elements.cancelModalBtn.addEventListener('click', closeTaskModal);
    elements.taskModalOverlay.addEventListener('click', (e) => {
      if (e.target === elements.taskModalOverlay) closeTaskModal();
    });

    elements.closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
    elements.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    elements.deleteModalOverlay.addEventListener('click', (e) => {
      if (e.target === elements.deleteModalOverlay) closeDeleteModal();
    });
    elements.confirmDeleteBtn.addEventListener('click', handleConfirmDelete);

    // Form submission
    elements.taskForm.addEventListener('submit', handleFormSubmit);

    // Search input
    elements.searchInput.addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      elements.clearSearchBtn.style.display = e.target.value ? 'block' : 'none';
      renderTasks();
    });

    elements.clearSearchBtn.addEventListener('click', () => {
      elements.searchInput.value = '';
      state.filters.search = '';
      elements.clearSearchBtn.style.display = 'none';
      renderTasks();
    });

    // Status filter buttons
    const pills = elements.statusFilterGroup.querySelectorAll('.pill');
    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        pills.forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        state.filters.status = pill.getAttribute('data-status');
        renderTasks();
      });
    });

    // Dropdown filters
    elements.courseFilter.addEventListener('change', (e) => {
      state.filters.course = e.target.value;
      renderTasks();
    });

    elements.priorityFilter.addEventListener('change', (e) => {
      state.filters.priority = e.target.value;
      renderTasks();
    });

    elements.sortBy.addEventListener('change', (e) => {
      state.filters.sortBy = e.target.value;
      renderTasks();
    });

    // Reset filters button
    elements.resetFiltersBtn.addEventListener('click', () => {
      state.filters.status = 'all';
      state.filters.course = 'all';
      state.filters.priority = 'all';
      state.filters.search = '';
      elements.searchInput.value = '';
      elements.clearSearchBtn.style.display = 'none';
      elements.courseFilter.value = 'all';
      elements.priorityFilter.value = 'all';
      pills.forEach((p) => {
        if (p.getAttribute('data-status') === 'all') p.classList.add('active');
        else p.classList.remove('active');
      });
      renderTasks();
    });

    // Keyboard accessibility: ESC key closes modals
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (elements.taskModalOverlay.classList.contains('active')) closeTaskModal();
        if (elements.deleteModalOverlay.classList.contains('active')) closeDeleteModal();
      }
    });
  }

  // Start app
  document.addEventListener('DOMContentLoaded', init);
})();
