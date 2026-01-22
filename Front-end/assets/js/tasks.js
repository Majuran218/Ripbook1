// API Base URL (update this to match your server configuration)
const API_BASE_URL = 'http://localhost/task-manager-project/backend/api';

// DOM Elements
let taskForm, taskList, filterButtons, searchInput;

// Current user ID (in a real app, this would come from authentication)
let currentUserId = 1;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeElements();
    loadTasks();
    setupEventListeners();
});

function initializeElements() {
    taskForm = document.getElementById('task-form');
    taskList = document.getElementById('task-list');
    filterButtons = document.querySelectorAll('.filter-btn');
    searchInput = document.getElementById('search-tasks');
}

function setupEventListeners() {
    // Task form submission
    if (taskForm) {
        taskForm.addEventListener('submit', handleTaskSubmit);
    }
    
    // Filter buttons
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            const status = this.getAttribute('data-status');
            filterTasks(status);
            
            // Update active filter button
            filterButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
    // Search input
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            searchTasks(this.value);
        });
    }
}

// Load tasks from API
async function loadTasks() {
    try {
        showLoading();
        
        const response = await fetch(`${API_BASE_URL}/tasks/read.php?user_id=${currentUserId}`);
        const tasks = await response.json();
        
        displayTasks(tasks);
    } catch (error) {
        console.error('Error loading tasks:', error);
        showMessage('Failed to load tasks. Please try again.', 'error');
    } finally {
        hideLoading();
    }
}

// Display tasks in the UI
function displayTasks(tasks) {
    if (!taskList) return;
    
    if (tasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-clipboard-list"></i>
                <h3>No tasks yet</h3>
                <p>Add your first task to get started!</p>
            </div>
        `;
        return;
    }
    
    taskList.innerHTML = '';
    
    tasks.forEach(task => {
        const taskElement = createTaskElement(task);
        taskList.appendChild(taskElement);
    });
}

// Create HTML for a single task
function createTaskElement(task) {
    const taskElement = document.createElement('div');
    taskElement.className = `task-item ${task.status} priority-${task.priority}`;
    taskElement.dataset.id = task.id;
    
    // Format date
    const dueDate = task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No due date';
    
    // Priority badge color
    const priorityColors = {
        high: 'danger',
        medium: 'warning',
        low: 'success'
    };
    
    // Status icon
    const statusIcons = {
        pending: 'fa-clock',
        in_progress: 'fa-spinner',
        completed: 'fa-check-circle'
    };
    
    taskElement.innerHTML = `
        <div class="task-header">
            <div class="task-checkbox">
                <input type="checkbox" ${task.status === 'completed' ? 'checked' : ''} 
                       onchange="toggleTaskStatus(${task.id}, this.checked)">
            </div>
            <div class="task-title">
                <h4>${escapeHtml(task.title)}</h4>
                <div class="task-meta">
                    <span class="task-status ${task.status}">
                        <i class="fas ${statusIcons[task.status]}"></i>
                        ${formatStatus(task.status)}
                    </span>
                    <span class="task-priority priority-${task.priority}">
                        <i class="fas fa-flag"></i>
                        ${task.priority}
                    </span>
                    <span class="task-date">
                        <i class="fas fa-calendar"></i>
                        ${dueDate}
                    </span>
                </div>
            </div>
            <div class="task-actions">
                <button class="btn-icon" onclick="editTask(${task.id})" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon btn-danger" onclick="deleteTask(${task.id})" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
        <div class="task-description">
            <p>${escapeHtml(task.description) || 'No description provided.'}</p>
        </div>
    `;
    
    return taskElement;
}

// Handle task form submission
async function handleTaskSubmit(e) {
    e.preventDefault();
    
    const taskId = document.getElementById('task-id').value;
    const title = document.getElementById('task-title').value.trim();
    const description = document.getElementById('task-description').value.trim();
    const priority = document.getElementById('task-priority').value;
    const dueDate = document.getElementById('task-due-date').value;
    
    if (!title) {
        showMessage('Task title is required', 'error');
        return;
    }
    
    const taskData = {
        user_id: currentUserId,
        title: title,
        description: description,
        priority: priority,
        due_date: dueDate || null,
        status: 'pending'
    };
    
    try {
        let response;
        
        if (taskId) {
            // Update existing task
            taskData.id = taskId;
            response = await fetch(`${API_BASE_URL}/tasks/update.php`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(taskData)
            });
        } else {
            // Create new task
            response = await fetch(`${API_BASE_URL}/tasks/create.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(taskData)
            });
        }
        
        const result = await response.json();
        
        if (response.ok) {
            showMessage(taskId ? 'Task updated successfully!' : 'Task created successfully!', 'success');
            resetTaskForm();
            loadTasks();
        } else {
            throw new Error(result.message || 'Failed to save task');
        }
    } catch (error) {
        console.error('Error saving task:', error);
        showMessage(error.message || 'Failed to save task. Please try again.', 'error');
    }
}

// Delete a task
async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/tasks/delete.php`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                id: taskId,
                user_id: currentUserId
            })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showMessage('Task deleted successfully!', 'success');
            loadTasks();
        } else {
            throw new Error(result.message || 'Failed to delete task');
        }
    } catch (error) {
        console.error('Error deleting task:', error);
        showMessage('Failed to delete task. Please try again.', 'error');
    }
}

// Toggle task status
async function toggleTaskStatus(taskId, isCompleted) {
    try {
        const response = await fetch(`${API_BASE_URL}/tasks/update.php`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                id: taskId,
                user_id: currentUserId,
                status: isCompleted ? 'completed' : 'pending'
            })
        });
        
        if (response.ok) {
            loadTasks();
        }
    } catch (error) {
        console.error('Error updating task status:', error);
        showMessage('Failed to update task status.', 'error');
    }
}

// Edit task - load into form
async function editTask(taskId) {
    try {
        const response = await fetch(`${API_BASE_URL}/tasks/read.php?user_id=${currentUserId}`);
        const tasks = await response.json();
        
        const task = tasks.find(t => t.id == taskId);
        
        if (task) {
            document.getElementById('task-id').value = task.id;
            document.getElementById('task-title').value = task.title;
            document.getElementById('task-description').value = task.description;
            document.getElementById('task-priority').value = task.priority;
            document.getElementById('task-due-date').value = task.due_date || '';
            
            // Scroll to form
            document.getElementById('task-form-section').scrollIntoView({ behavior: 'smooth' });
            
            // Change form title
            document.querySelector('#task-form-section h2').textContent = 'Edit Task';
            
            showMessage('Task loaded for editing', 'info');
        }
    } catch (error) {
        console.error('Error loading task for editing:', error);
        showMessage('Failed to load task for editing.', 'error');
    }
}

// Filter tasks by status
function filterTasks(status) {
    const tasks = document.querySelectorAll('.task-item');
    
    tasks.forEach(task => {
        if (status === 'all' || task.classList.contains(status)) {
            task.style.display = 'block';
        } else {
            task.style.display = 'none';
        }
    });
}

// Search tasks
function searchTasks(query) {
    const tasks = document.querySelectorAll('.task-item');
    const searchTerm = query.toLowerCase();
    
    tasks.forEach(task => {
        const title = task.querySelector('.task-title h4').textContent.toLowerCase();
        const description = task.querySelector('.task-description p').textContent.toLowerCase();
        
        if (title.includes(searchTerm) || description.includes(searchTerm)) {
            task.style.display = 'block';
        } else {
            task.style.display = 'none';
        }
    });
}

// Reset task form
function resetTaskForm() {
    if (taskForm) {
        taskForm.reset();
        document.getElementById('task-id').value = '';
        document.querySelector('#task-form-section h2').textContent = 'Add New Task';
    }
}

// Show loading indicator
function showLoading() {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
        loadingElement.style.display = 'flex';
    }
}

// Hide loading indicator
function hideLoading() {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
        loadingElement.style.display = 'none';
    }
}

// Show message to user
function showMessage(message, type = 'info') {
    // Remove existing message
    const existingMessage = document.querySelector('.message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // Create message element
    const messageElement = document.createElement('div');
    messageElement.className = `message message-${type}`;
    messageElement.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">&times;</button>
    `;
    
    // Add to page
    document.body.appendChild(messageElement);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (messageElement.parentElement) {
            messageElement.remove();
        }
    }, 5000);
}

// Helper functions
function formatStatus(status) {
    return status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}