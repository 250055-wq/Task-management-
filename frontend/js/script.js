 const API_URL = 'http://localhost:3000/api/tasks';
let allTasks = [];

const TEAM_MEMBERS = [
    { name: 'Nigora', role: 'Frontend Dasturchi (UI/UX & Doska)' },
    { name: 'Shirin', role: 'Frontend Dasturchi (Statistika & Qidiruv)' },
    { name: 'Nozima', role: 'Backend Dasturchi (Node.js & REST API)' },
    { name: 'Sevara', role: 'Database Mutaxassisi (JSON Ma\'lumotlar Bazasi)' }
];

document.addEventListener('DOMContentLoaded', () => {
    fetchTasks();

    const addBtn = document.getElementById('addTaskBtn');
    const titleInput = document.getElementById('taskTitle');
    const searchInput = document.getElementById('searchInput');

    if (addBtn) addBtn.addEventListener('click', addNewTask);

    if (titleInput) {
        titleInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') addNewTask();
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const keyword = e.target.value.toLowerCase();
            const filtered = allTasks.filter(t =>
                t.title.toLowerCase().includes(keyword) ||
                t.assignee.toLowerCase().includes(keyword)
            );
            renderTasks(filtered);
        });
    }
});

// Bo'limlar (Tab) o'rtasida almashish
function switchTab(tabName, btnEl) {
    document.querySelectorAll('.tab-section').forEach(sec => sec.style.display = 'none');
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));

    document.getElementById(`tab-${tabName}`).style.display = 'flex';
    btnEl.classList.add('active');

    if (tabName === 'team') renderTeam();
    if (tabName === 'reports') renderReports();
}

async function fetchTasks() {
    const dot = document.getElementById('serverDot');
    const text = document.getElementById('serverText');

    try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error("Server xatosi");
        allTasks = await res.json();
        renderTasks(allTasks);

        if (dot && text) {
            dot.className = 'status-dot online';
            text.innerText = 'Backend ulangan (Online)';
        }
    } catch (err) {
        if (dot && text) {
            dot.className = 'status-dot offline';
            text.innerText = 'Server o\'chiq (Offline)';
        }
    }
}

async function addNewTask() {
    const titleInput = document.getElementById('taskTitle');
    const assigneeEl = document.getElementById('taskAssignee');
    const priorityEl = document.getElementById('taskPriority');

    if (!titleInput || !titleInput.value.trim()) {
        return alert("Vazifa nomini kiriting!");
    }

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: titleInput.value.trim(),
                assignee: assigneeEl ? assigneeEl.value : "Nigora",
                priority: priorityEl ? priorityEl.value : "O'rta muhimlik",
                status: 'todo'
            })
        });

        if (res.ok) {
            titleInput.value = '';
            await fetchTasks();
        }
    } catch (err) {
        alert("Backend server ishlamayapti! Terminalda 'node backend/server.js' ni yoqing.");
    }
}

function renderTasks(tasks) {
    const todoList = document.getElementById('todoList');
    const progressList = document.getElementById('progressList');
    const doneList = document.getElementById('doneList');

    if (!todoList || !progressList || !doneList) return;

    todoList.innerHTML = '';
    progressList.innerHTML = '';
    doneList.innerHTML = '';

    let todoCount = 0, progressCount = 0, doneCount = 0;

    tasks.forEach(task => {
        const safeTitle = task.title.replace(/'/g, "\\'").replace(/"/g, '"');
        const createdTime = new Date(task.id).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });

        const card = document.createElement('div');
        card.className = 'task-card';
        card.innerHTML = `
            <div class="task-meta">
                <span>👤 ${task.assignee}</span>
                <span>🔥 ${task.priority}</span>
            </div>
            <div class="task-title">${task.title}</div>
            <div class="task-date">🕒 Qo'shilgan vaqt: ${createdTime}</div>
            <div class="task-actions">
                ${task.status !== 'todo' ? `<button class="btn-sm" onclick="updateStatus(${task.id}, 'todo')">⬅️ Rejaga</button>` : ''}
                ${task.status !== 'inprogress' ? `<button class="btn-sm" onclick="updateStatus(${task.id}, 'inprogress')">⚡ Jarayonga</button>` : ''}
                ${task.status !== 'done' ? `<button class="btn-sm" onclick="updateStatus(${task.id}, 'done')">✅ Bajarildi</button>` : ''}
                <button class="btn-sm" onclick="editTask(${task.id}, '${safeTitle}')">✏️</button>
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

function renderTeam() {
    const teamGrid = document.getElementById('teamGrid');
    if (!teamGrid) return;

    teamGrid.innerHTML = TEAM_MEMBERS.map(member => {
        const memberTasks = allTasks.filter(t => t.assignee === member.name);
        const doneTasks = memberTasks.filter(t => t.status === 'done').length;
        return `
            <div class="report-card">
                <h3>👤 ${member.name}</h3>
                <p style="color: #0284c7; font-size: 14px; margin: 6px 0 14px;">${member.role}</p>
                <p>Jami biriktirilgan vazifalar: <b>${memberTasks.length} ta</b></p>
                <p>Bajarilgan vazifalar: <b style="color: #16a34a;">${doneTasks} ta</b></p>
            </div>
        `;
    }).join('');
}

function renderReports() {
    const reportBox = document.getElementById('reportBox');
    if (!reportBox) return;

    const total = allTasks.length;
    const done = allTasks.filter(t => t.status === 'done').length;
    const progress = allTasks.filter(t => t.status === 'inprogress').length;
    const todo = allTasks.filter(t => t.status === 'todo').length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);

    reportBox.innerHTML = `
        <h3>📈 Loyihaning umumiy samaradorligi: ${percent}%</h3>
        <div class="progress-bar-bg">
            <div class="progress-bar-fill" style="width: ${percent}%"></div>
        </div>
        <p style="margin-top: 12px;">📌 Rejada: <b>${todo} ta</b> | ⚡ Jarayonda: <b>${progress} ta</b> | ✅ Bajarilgan: <b>${done} ta</b></p>
    `;
}

async function updateStatus(id, newStatus) {
    await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
    });
    await fetchTasks();
}

async function editTask(id, oldTitle) {
    const newTitle = prompt("Vazifa nomini tahrirlang:", oldTitle);
    if (newTitle && newTitle.trim() !== '') {
        await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: newTitle.trim() })
        });
        await fetchTasks();
    }
}

async function deleteTask(id) {
    if (confirm("Haqiqatan ham bu vazifani o'chirmoqchimisiz?")) {
        await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        await fetchTasks();
    }
}

async function clearAllTasks() {
    if (confirm("Barcha vazifalarni o'chirib tashlamoqchimisiz?")) {
        for (const task of allTasks) {
            await fetch(`${API_URL}/${task.id}`, { method: 'DELETE' });
        }
        await fetchTasks();
        alert("Baza tozalandi!");
    }
}
