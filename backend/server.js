const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Frontend fayllarini server orqali ochish
app.use(express.static(path.join(__dirname, '../frontend')));

// Ma'lumotlar bazasi fayli (tasks.json)
const DB_FILE = path.join(__dirname, 'tasks.json');

// Agar tasks.json bo'lmasa, bo'sh massiv bilan yaratadi
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2));
}

function readTasks() {
    try {
        const data = fs.readFileSync(DB_FILE, 'utf8');
        return data ? JSON.parse(data) : [];
    } catch (err) {
        return [];
    }
}

function writeTasks(tasks) {
    fs.writeFileSync(DB_FILE, JSON.stringify(tasks, null, 2));
}

// 1. Barcha vazifalarni olish (GET)
app.get('/api/tasks', (req, res) => {
    res.json(readTasks());
});

// 2. Yangi vazifa qo'shish (POST)
app.post('/api/tasks', (req, res) => {
    if (!req.body.title || !req.body.title.trim()) {
        return res.status(400).json({ message: "Vazifa nomi bo'sh bo'lmasligi kerak" });
    }

    const tasks = readTasks();
    const newTask = {
        id: Date.now(),
        title: req.body.title.trim(),
        assignee: req.body.assignee || "Sardor",
        priority: req.body.priority || "O'rta muhimlik",
        status: req.body.status || "todo"
    };

    tasks.push(newTask);
    writeTasks(tasks);
    res.status(201).json(newTask);
});

// 3. Vazifa statusini yoki matnini yangilash (PUT)
app.put('/api/tasks/:id', (req, res) => {
    const tasks = readTasks();
    const index = tasks.findIndex(t => t.id == req.params.id);

    if (index === -1) {
        return res.status(404).json({ message: "Vazifa topilmadi" });
    }

    if (req.body.status !== undefined) tasks[index].status = req.body.status;
    if (req.body.title !== undefined) tasks[index].title = req.body.title.trim();

    writeTasks(tasks);
    res.json(tasks[index]);
});

// 4. Vazifani o'chirish (DELETE)
app.delete('/api/tasks/:id', (req, res) => {
    let tasks = readTasks();
    tasks = tasks.filter(t => t.id != req.params.id);
    writeTasks(tasks);
    res.json({ message: "Vazifa o'chirildi" });
});

app.listen(3000, () => {
    console.log('Server http://localhost:3000 manzilida ishga tushdi');
});