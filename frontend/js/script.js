 const API_URL = 'http://localhost:3000/api/tasks';

document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
    document.getElementById('taskTitle').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });
});

async function loadTasks() {
    const res = await fetch(API_URL);
    const tasks = await res.json();
    renderBoard(tasks);
}

function renderBoard(tasks) {
    const todoList = document.getElementById('todoList');
    const progressList = document.getElementById('progressList');
    const doneList = document.getElementById('doneList');

    todoList.innerHTML = '';
    progressList.innerHTML = '';
    doneList.innerHTML = '';

    let todoCount = 0, progressCount = 0, doneCount = 0;

    tasks.forEach(task => {
        const card = createTaskCard(task);
        if (task.status === 'In Progress') {
            progressList.appendChild(card);
            progressCount++;
        } else if (task.status === 'Done') {
            doneList.appendChild(card);
            doneCount++;
        } else {
            todoList.appendChild(card);
            todoCount++;
        }
    });

    document.getElementById('todoCount').textContent = todoCount;
    document.getElementById('progressCount').textContent = progressCount;
    document.getElementById('doneCount').textContent = doneCount;

    document.getElementById('totalCount').textContent = tasks.length;
    document.getElementById('todoStat').textContent = todoCount;
    document.getElementById('progressStat').textContent = progressCount;
    document.getElementById('doneStat').textContent = doneCount;
}

function createTaskCard(task) {
    const div = document.createElement('div');
    div.className = 'task-card';
    const priorityClass = task.priority === "O'rta" ? "Orta" : (task.priority || "Orta");
    
    let nextStatus = '', moveBtnText = '';
    if (task.status === 'To Do' || !task.status) {
        nextStatus = 'In Progress'; moveBtnText = 'Boshlash ➔';
    } else if (task.status === 'In Progress') {
        nextStatus = 'Done'; moveBtnText = 'Tugatish ✔';
    }

    div.innerHTML = `
        <div class="task-meta">
            <span>👤 ${task.assignee}</span>
            <span class="badge badge-${priorityClass}">${task.priority}</span>
        </div>
        <h3>${task.title}</h3>
        <div class="card-actions">
            ${nextStatus ? `<button type="button" class="btn-small btn-move" onclick="changeStatus(${task.id}, '${nextStatus}')">${moveBtnText}</button>` : '<span></span>'}
            <button type="button" class="btn-small btn-del" onclick="deleteTask(${task.id})">O'chirish</button>
        </div>
    `;
    return div;
}

async function addTask() {
    const titleInput = document.getElementById('taskTitle');
    const assigneeInput = document.getElementById('taskAssignee');
    const priorityInput = document.getElementById('taskPriority');

    const title = titleInput.value.trim();
    if (!title) {
        titleInput.style.borderColor = '#e11d48';
        titleInput.focus();
        return;
    }
    titleInput.style.borderColor = '#e2e8f0';

    await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            title,
            assignee: assigneeInput.value.trim() || "Biriktirilmagan",
            priority: priorityInput.value,
            status: "To Do"
        })
    });

    titleInput.value = '';
    assigneeInput.value = '';
    loadTasks();
}

async function changeStatus(id, newStatus) {
    await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
    });
    loadTasks();
}

async function deleteTask(id) {
    await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    loadTasks();
}