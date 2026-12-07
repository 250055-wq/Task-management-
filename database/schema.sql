-- ==========================================
-- TaskFlow Pro - Ma'lumotlar Bazasi Sxemasi
-- Mas'ul: Sevara (Database Mutaxassisi)
-- ==========================================

-- 1. Jamoa a'zolari jadvali
CREATE TABLE IF NOT EXISTS team_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    module TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Vazifalar jadvali (Kanban doska uchun)
CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    assignee TEXT NOT NULL,
    priority TEXT DEFAULT 'O''rta muhimlik' CHECK(priority IN ('Past muhimlik', 'O''rta muhimlik', 'Yuqori muhimlik')),
    status TEXT DEFAULT 'todo' CHECK(status IN ('todo', 'progress', 'done')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tezkor qidiruv uchun indekslar
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee);

-- 4. Jamoa a'zolarini boshlang'ich kiritish
INSERT INTO team_members (name, role, module) VALUES
    ('Nigora', 'Frontend Dasturchi (UI/UX & Doska)', 'Frontend'),
    ('Shirin', 'Frontend Dasturchi (Statistika & Qidiruv)', 'Frontend'),
    ('Nozima', 'Backend Dasturchi (Node.js & REST API)', 'Backend'),
    ('Sevara', 'Database Mutaxassisi (SQLite Ma''lumotlar Bazasi)', 'Database');

-- 5. Namuna vazifalarni kiritish
INSERT INTO tasks (title, assignee, priority, status) VALUES
    ('Glassmorphism dizayn va ustunlar animatsiyasini sozlash', 'Nigora (Frontend)', 'Yuqori muhimlik', 'done'),
    ('Qidiruv va statistika kartochkalarini ulash', 'Shirin (Frontend)', 'O''rta muhimlik', 'progress'),
    ('REST API marshrutlarini bazaga bog''lash', 'Nozima (Backend)', 'Yuqori muhimlik', 'progress'),
    ('Ma''lumotlar bazasi sxemasini (schema.sql) yaratish', 'Sevara (Database)', 'O''rta muhimlik', 'todo');
    