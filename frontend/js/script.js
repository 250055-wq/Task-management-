const API_URL = 'http://localhost:3000/api/tasks';
let allTasks = [];

// Sahifa yuklanganda vazifalarni olish
document.addEventListener('DOMContentLoaded', fetchTasks);

async function fetchTasks() {
    try {
        const res = await fetch(API_URL);
        allTasks = await res.json();
        renderTasks(allTasks);
    } catch (err) {
        console.error("Serverga ulanishda xatolik:", err);
    }
}

function renderTasks(tasks) {
    const todoList = document.getElementById('todoList');
    const progressList = document.getElementById('progressList');
    const doneList = document.getElementById('doneList');

    todoList.innerHTML = '';
    progressList.innerHTML = '';
    doneList.innerHTML = '';

    let todoCount = 0, progressCount = 0, doneCount = 0;

    tasks.forEach(task => {
        const card = document.createElement('div');
        card.className = 'task-card';
        card.innerHTML = `
            <div class="task-meta">
                <span>👤 ${task.assignee}</span>
                <span>🔥 ${task.priority}</span>
            </div>
            <div class="task-title">${task.title}</div>
            <div class="task-actions">
                ${task.status !== 'todo' ? `<button class="btn-sm" onclick="updateStatus(${task.id}, 'todo')">⬅️ Rejaga</button>` : ''}
                ${task.status !== 'inprogress' ? `<button class="btn-sm" onclick="updateStatus(${task.id}, 'inprogress')">⚡ Jarayonga</button>` : ''}
                ${task.status !== 'done' ? `<button class="btn-sm" onclick="updateStatus(${task.id}, 'done')">✅ Bajarildi</button>` : ''}
                <button class="btn-sm" onclick="editTask(${task.id}, '${task.title.replace(/'/g, "\\'")}')">✏️</button>
                <button class="btn-sm btn-del" onclick="deleteTask(${task.id})">🗑️</button>
            </div>
        `;

        if (task.status === 'todo') {
            todoList.appendChild(card);
            todoCount++;
        } else if (task.status === 'inprogress') {
            progressList.appendChild(card);
            progressCount++;
        } else {
            doneList.appendChild(card);
            doneCount++;
        }
    });

    document.getElementById('todoBadge').innerText = todoCount;
    document.getElementById('progressBadge').innerText = progressCount;
    document.getElementById('doneBadge').innerText = doneCount;

    document.getElementById('totalCount').innerText = tasks.length;
    document.getElementById('progressCount').innerText = progressCount;
    document.getElementById('doneCount').innerText = doneCount;
}

// Yangi vazifa qo'shish
document.getElementById('addTaskBtn').addEventListener('click', async () => {
    const titleInput = document.getElementById('taskTitle');
    const assignee = document.getElementById('taskAssignee').value;
    const priority = document.getElementById('taskPriority').value;

    if (!titleInput.value.trim()) return alert("Vazifa nomini kiriting!");

    await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            title: titleInput.value,
            assignee,
            priority,
            status: 'todo'
        })
    });

    titleInput.value = '';
    fetchTasks();
});

// Statusni o'zgartirish
async function updateStatus(id, newStatus) {
    await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
    });
    fetchTasks();
}

// Vazifa matnini tahrirlash
async function editTask(id, oldTitle) {
    const newTitle = prompt("Vazifa nomini tahrirlang:", oldTitle);
    if (newTitle && newTitle.trim() !== '') {
        await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: newTitle.trim() })
        });
        fetchTasks();
    }
}

// Vazifani o'chirish
async function deleteTask(id) {
    if (confirm("Haqiqatan ham bu vazifani o'chirmoqchimisiz?")) {
        await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        fetchTasks();
    }
}

// Qidiruv funksiyasi
document.getElementById('searchInput').addEventListener('input', (e) => {
    const keyword = e.target.value.toLowerCase();
    const filtered = allTasks.filter(t => 
        t.title.toLowerCase().includes(keyword) || 
        t.assignee.toLowerCase().includes(keyword)
    );
    renderTasks(filtered);
});