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

if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2));
}

// 1. Barcha vazifalarni olish (GET)
app.get('/api/tasks', (req, res) => {
    const tasks = JSON.parse(fs.readFileSync(DB_FILE));
    res.json(tasks);
});

// 2. Yangi vazifa qo'shish (POST)
app.post('/api/tasks', (req, res) => {
    const tasks = JSON.parse(fs.readFileSync(DB_FILE));
    const newTask = {
        id: Date.now(),
        title: req.body.title,
        assignee: req.body.assignee || "Biriktirilmagan",
        priority: req.body.priority || "O'rta",
        status: req.body.status || "To Do"
    };
    tasks.push(newTask);
    fs.writeFileSync(DB_FILE, JSON.stringify(tasks, null, 2));
    res.status(201).json(newTask);
});

// 3. Vazifa statusini o'zgartirish (PUT)
app.put('/api/tasks/:id', (req, res) => {
    let tasks = JSON.parse(fs.readFileSync(DB_FILE));
    const index = tasks.findIndex(t => t.id == req.params.id);
    if (index === -1) return res.status(404).json({ message: "Topilmadi" });

    tasks[index].status = req.body.status;
    fs.writeFileSync(DB_FILE, JSON.stringify(tasks, null, 2));
    res.json(tasks[index]);
});

// 4. Vazifani o'chirish (DELETE)
app.delete('/api/tasks/:id', (req, res) => {
    let tasks = JSON.parse(fs.readFileSync(DB_FILE));
    tasks = tasks.filter(t => t.id != req.params.id);
    fs.writeFileSync(DB_FILE, JSON.stringify(tasks, null, 2));
    res.json({ message: "O'chirildi" });
});

app.listen(3000, () => {
    console.log('Server http://localhost:3000 manzilida ishga tushdi');
});