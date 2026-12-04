// Vazifalarni brauzer xotirasidan olish
let tasks = JSON.parse(localStorage.getItem('taskflow_tasks')) || [];

// Sahifa to'liq yuklanganda ishga tushirish
document.addEventListener('DOMContentLoaded', () => {
    renderBoard();

    const titleInput = document.getElementById('taskTitle');
    if (titleInput) {
        titleInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') addTask();
        });
    }
});

// Barcha vazifalarni ekranga chizish
function renderBoard() {
    const todoList = document.getElementById('todoList');
    const progressList = document.getElementById('progressList');
    const doneList = document.getElementById('doneList');

    todoList.innerHTML = '';
    progressList.innerHTML = '';
    doneList.innerHTML = '';

    let todoCount = 0;
    let progressCount = 0;
    let doneCount = 0;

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

    // Ustunlardagi raqamlarni yangilash
    document.getElementById('todoCount').textContent = todoCount;
    document.getElementById('progressCount').textContent = progressCount;
    document.getElementById('doneCount').textContent = doneCount;

    // Tepadagi statistika kartalarini yangilash
    document.getElementById('totalCount').textContent = tasks.length;
    document.getElementById('todoStat').textContent = todoCount;
    document.getElementById('progressStat').textContent = progressCount;
    document.getElementById('doneStat').textContent = doneCount;
}

// Har bir vazifa kartochkasini yaratish
function createTaskCard(task) {
    const div = document.createElement('div');
    div.className = 'task-card';
    
    const priorityClass = task.priority === "O'rta" ? "Orta" : (task.priority || "Orta");
    
    let nextStatus = '';
    let moveBtnText = '';
    if (task.status === 'To Do' || !task.status) {
        nextStatus = 'In Progress';
        moveBtnText = 'Boshlash ➔';
    } else if (task.status === 'In Progress') {
        nextStatus = 'Done';
        moveBtnText = 'Tugatish ✔';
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

// Yangi vazifa qo'shish
function addTask() {
    const titleInput = document.getElementById('taskTitle');
    const assigneeInput = document.getElementById('taskAssignee');
    const priorityInput = document.getElementById('taskPriority');

    const title = titleInput.value.trim();
    if (!title) {
        titleInput.style.borderColor = '#e11d48';
        titleInput.placeholder = "Avval vazifa nomini kiriting!";
        titleInput.focus();
        return;
    }
    titleInput.style.borderColor = '#e2e8f0';

    const newTask = {
        id: Date.now(),
        title: title,
        assignee: assigneeInput.value.trim() || "Biriktirilmagan",
        priority: priorityInput.value,
        status: "To Do"
    };

    tasks.push(newTask);
    saveAndRender();

    titleInput.value = '';
    assigneeInput.value = '';
}

// Vazifa statusini o'zgartirish
function changeStatus(id, newStatus) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.status = newStatus;
        saveAndRender();
    }
}

// Vazifani o'chirish
function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveAndRender();
}

// Ma'lumotlarni saqlash va ekranni yangilash
function saveAndRender() {
    localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
    renderBoard();
}