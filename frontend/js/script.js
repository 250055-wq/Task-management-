 const STORAGE_KEY = 'taskflow_pro_uz_v2';

const defaultCategories = [
  { id: 'work', name: 'Ish va Loyihalar', color: '#4f46e5' },
  { id: 'study', name: "O'qish va Rivojlanish", color: '#0891b2' },
  { id: 'personal', name: 'Shaxsiy hayot', color: '#059669' },
  { id: 'health', name: "Sog'liq va Sport", color: '#e11d48' },
  { id: 'finance', name: 'Moliya', color: '#d97706' }
];

const projectTemplates = [
  {
    id: 'tpl_dev',
    title: "Dasturiy loyiha (Frontend + Backend)",
    desc: "GitHub repository, arxitektura, asosiy funksiyalar va test bosqichlari.",
    category: 'work',
    priority: 'high',
    budget: 1500000,
    subtasks: [
      "GitHub repository va branch tuzilmasini sozlash",
      "Asosiy interfeys va sahifalarni tayyorlash",
      "Ma'lumotlar bazasi va API bilan ulash",
      "Xatoliklarni tekshirish va reliz qilish"
    ]
  },
  {
    id: 'tpl_web',
    title: "Veb-loyihani ishga tushirish",
    desc: "Rejalashtirish, dizayn, dasturlash va testdan o'tkazish bosqichlari.",
    category: 'work',
    priority: 'high',
    budget: 500000,
    subtasks: ["Texnik topshiriq tuzish", "UI/UX maketni tasdiqlash", "Frontend va Backendni yakunlash", "Serverga joylash (Deploy)"]
  },
  {
    id: 'tpl_exam',
    title: "Imtihon va Taqdimotga tayyorgarlik",
    desc: "Mavzularni takrorlash, konspekt yozish va taqdimot tayyorlash.",
    category: 'study',
    priority: 'high',
    budget: 0,
    subtasks: ["Barcha mavzular ro'yxatini tuzish", "Qisqa konspekt tayyorlash", "Slaydlar taqdimotini yig'ish", "Sinov mashqini bajarish"]
  },
  {
    id: 'tpl_trip',
    title: "Safar va Xaridlarni rejalashtirish",
    desc: "Yo'nalish, byudjet va zaruriy narsalar ro'yxati.",
    category: 'personal',
    priority: 'medium',
    budget: 1200000,
    subtasks: ["Byudjet ajratish", "Chipta yoki turar joyni bron qilish", "Zaruriy buyumlar ro'yxatini tuzish"]
  }
];

const todayStr = new Date().toISOString().split('T')[0];
const tomorrowDate = new Date();
tomorrowDate.setDate(tomorrowDate.getDate() + 1);
const tomorrowStr = tomorrowDate.toISOString().split('T')[0];

let state = {
  tasks: [
    {
      id: 't1',
      title: "Yangi veb-ilova arxitekturasini yakunlash",
      desc: "Barcha modullarni tekshirish va hujjatlashtirish.",
      category: 'work',
      priority: 'high',
      status: 'inprogress',
      dueDate: todayStr,
      dueTime: '16:00',
      recurring: 'none',
      estimate: 60,
      budget: 250000,
      link: 'https://github.com',
      tags: ['dasturlash', 'muhim'],
      starred: true,
      completed: false,
      subtasks: [
        { id: 's1', text: "Ma'lumotlar bazasi sxemasini tuzish", done: true },
        { id: 's2', text: "Interfeys dizaynini moslashtirish", done: false }
      ],
      comments: [{ text: "Asosiy qismi tayyor bo'ldi.", time: "Bugun, 10:30" }],
      createdAt: Date.now() - 3600000
    }
  ],
  trash: [],
  categories: [...defaultCategories],
  habits: [
    { id: 'h1', name: "2 litr suv ichish", doneToday: false, streak: 4 },
    { id: 'h2', name: "30 daqiqa kitob o'qish", doneToday: true, streak: 7 }
  ],
  activityLog: [
    { text: "Tizim ishga tushirildi", time: "Bugun" }
  ],
  scratchpad: "",
  xp: 45,
  streak: 3,
  pomodorosCompleted: 2,
  darkMode: false,
  accentTheme: 'indigo'
};

let currentView = 'list';
let quickFilter = 'all';
let selectedCategory = 'all';
let selectedTaskIds = new Set();
let calendarDate = new Date();
let modalSubtasks = [];
let modalComments = [];
let activeFocusTaskId = null;

let timerMode = 'focus';
let timerSeconds = 25 * 60;
let timerInterval = null;
let isTimerRunning = false;

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      state = { ...state, ...JSON.parse(saved) };
    } catch (e) {}
  } else {
    saveState();
  }
  if (state.darkMode) document.documentElement.classList.add('dark');
  document.documentElement.setAttribute('data-theme', state.accentTheme || 'indigo');
  document.getElementById('quickScratchpad').value = state.scratchpad || '';
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function logActivity(text) {
  const time = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
  state.activityLog.unshift({ text, time });
  if (state.activityLog.length > 30) state.activityLog.pop();
}

function renderAll() {
  const searchVal = document.getElementById('globalSearch').value;
  document.getElementById('clearSearchBtn').classList.toggle('hidden', !searchVal);

  updateCounts();
  updateGamificationUI();
  renderSidebarCategories();
  renderHabits();
  renderActivityLog();

  if (currentView === 'list') renderListView();
  if (currentView === 'kanban') renderKanbanView();
  if (currentView === 'calendar') renderCalendarView();
  if (currentView === 'matrix') renderMatrixView();
  if (currentView === 'timeline') renderTimelineView();
  if (currentView === 'analytics') renderAnalyticsView();
  if (currentView === 'trash') renderTrashView();

  lucide.createIcons();
}

function getFilteredTasks() {
  const query = document.getElementById('globalSearch').value.toLowerCase().trim();
  const priorityF = document.getElementById('priorityFilter').value;
  const sortBy = document.getElementById('sortBy').value;

  let filtered = state.tasks.filter(t => {
    if (query) {
      const inTitle = t.title.toLowerCase().includes(query);
      const inDesc = (t.desc || '').toLowerCase().includes(query);
      const inTags = (t.tags || []).some(tag => tag.toLowerCase().includes(query.replace('#', '')));
      if (!inTitle && !inDesc && !inTags) return false;
    }
    if (selectedCategory !== 'all' && t.category !== selectedCategory) return false;
    if (priorityF !== 'all' && t.priority !== priorityF) return false;
    if (quickFilter === 'today' && t.dueDate !== todayStr) return false;
    if (quickFilter === 'starred' && !t.starred) return false;
    if (quickFilter === 'completed' && !t.completed) return false;
    if (quickFilter === 'overdue') {
      if (!t.dueDate || t.dueDate >= todayStr || t.completed) return false;
    }
    return true;
  });

  const pWeight = { high: 3, medium: 2, low: 1 };
  filtered.sort((a, b) => {
    if (a.starred !== b.starred) return b.starred ? 1 : -1;
    if (sortBy === 'priority') return pWeight[b.priority] - pWeight[a.priority];
    if (sortBy === 'dueDate') return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
    if (sortBy === 'budget') return (b.budget || 0) - (a.budget || 0);
    if (sortBy === 'alphabet') return a.title.localeCompare(b.title);
    return b.createdAt - a.createdAt;
  });

  return filtered;
}

function renderListView() {
  const container = document.getElementById('view-list');
  const tasks = getFilteredTasks();

  if (tasks.length === 0) {
    container.innerHTML = `<div class="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800"><p class="font-bold text-base">Vazifalar topilmadi</p><p class="text-xs text-slate-400 mt-1">Yangi vazifa qo'shing yoki filtrni o'zgartiring.</p></div>`;
    return;
  }

  container.innerHTML = tasks.map(task => {
    const cat = state.categories.find(c => c.id === task.category) || { name: 'Umumiy', color: '#64748b' };
    const isOverdue = task.dueDate && task.dueDate < todayStr && !task.completed;
    const subDone = (task.subtasks || []).filter(s => s.done).length;
    const subTotal = (task.subtasks || []).length;
    const isSelected = selectedTaskIds.has(task.id);

    const priorityBadge = {
      high: '<span class="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">Yuqori</span>',
      medium: '<span class="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">O\'rta</span>',
      low: '<span class="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">Past</span>'
    }[task.priority];

    return `
      <div class="fade-in bg-white dark:bg-slate-900 p-4 rounded-2xl border ${isSelected ? 'border-accent-500 ring-1 ring-accent-500' : 'border-slate-200/80 dark:border-slate-800'} hover:shadow-md transition-all flex items-start gap-3">
        <input type="checkbox" ${isSelected ? 'checked' : ''} onchange="toggleSelectTask('${task.id}')" class="mt-1.5 rounded border-slate-300 text-accent-600 cursor-pointer">
        <button onclick="toggleTaskComplete('${task.id}')" class="mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${task.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600 hover:border-accent-500'}">
          ${task.completed ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}
        </button>

        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <h4 onclick="openTaskModal('${task.id}')" class="font-semibold text-sm cursor-pointer hover:text-accent-600 ${task.completed ? 'line-through text-slate-400' : ''}">${escapeHtml(task.title)}</h4>
            ${priorityBadge}
            <span class="px-2 py-0.5 text-[11px] font-medium rounded-md text-white" style="background-color: ${cat.color}">${escapeHtml(cat.name)}</span>
            ${task.budget ? `<span class="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-amber-100/70 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">${Number(task.budget).toLocaleString()} so'm</span>` : ''}
          </div>

          ${task.desc ? `<p class="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">${escapeHtml(task.desc)}</p>` : ''}

          <div class="flex flex-wrap items-center gap-3 mt-2.5 text-[11px] text-slate-400">
            ${task.dueDate ? `<span class="flex items-center gap-1 ${isOverdue ? 'text-rose-500 font-semibold' : ''}"><i data-lucide="calendar" class="w-3.5 h-3.5"></i> ${task.dueDate} ${task.dueTime ? '• ' + task.dueTime : ''}</span>` : ''}
            ${subTotal > 0 ? `<span class="flex items-center gap-1 ${subDone === subTotal ? 'text-emerald-500 font-semibold' : ''}"><i data-lucide="check-square" class="w-3.5 h-3.5"></i> ${subDone}/${subTotal}</span>` : ''}
            ${task.link ? `<a href="${escapeHtml(task.link)}" target="_blank" class="flex items-center gap-1 text-accent-600 hover:underline"><i data-lucide="link" class="w-3.5 h-3.5"></i> Havola</a>` : ''}
            ${(task.tags || []).map(tag => `<span class="text-accent-600 dark:text-accent-400 font-medium">#${escapeHtml(tag)}</span>`).join('')}
          </div>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button onclick="focusOnTask('${task.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600" title="Fokus"><i data-lucide="play-circle" class="w-4 h-4"></i></button>
          <button onclick="toggleStar('${task.id}')" class="p-1.5 rounded-lg ${task.starred ? 'text-amber-400' : 'text-slate-400 hover:text-amber-400'}" title="Muhim"><i data-lucide="star" class="w-4 h-4 ${task.starred ? 'fill-amber-400' : ''}"></i></button>
          <button onclick="openTaskModal('${task.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-accent-600" title="Tahrirlash"><i data-lucide="edit-3" class="w-4 h-4"></i></button>
          <button onclick="moveToTrash('${task.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600" title="Savatga tashlash"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
        </div>
      </div>
    `;
  }).join('');
}

function renderKanbanView() {
  const tasks = getFilteredTasks();
  ['todo', 'inprogress', 'review', 'done'].forEach(status => {
    const colTasks = tasks.filter(t => (t.status || (t.completed ? 'done' : 'todo')) === status);
    document.getElementById(`kanban-count-${status}`).textContent = colTasks.length;
    document.getElementById(`kanban-${status}`).innerHTML = colTasks.map(t => {
      const cat = state.categories.find(c => c.id === t.category) || { name: 'Umumiy', color: '#64748b' };
      return `
        <div draggable="true" ondragstart="dragTask(event, '${t.id}')" onclick="openTaskModal('${t.id}')" class="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-grab">
          <span class="px-2 py-0.5 text-[10px] font-semibold rounded text-white" style="background-color:${cat.color}">${escapeHtml(cat.name)}</span>
          <h4 class="font-semibold text-xs mt-2 ${t.completed ? 'line-through text-slate-400' : ''}">${escapeHtml(t.title)}</h4>
          <div class="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400">
            <span>${t.dueDate || 'Muddatsiz'}</span>
            <span class="font-bold uppercase">${t.priority}</span>
          </div>
        </div>
      `;
    }).join('');
  });
}

function dragTask(ev, id) { ev.dataTransfer.setData('text/plain', id); }
function allowDrop(ev) { ev.preventDefault(); ev.currentTarget.classList.add('drag-over'); }
function leaveDrop(ev) { ev.currentTarget.classList.remove('drag-over'); }
function dropTask(ev, newStatus) {
  ev.preventDefault();
  ev.currentTarget.classList.remove('drag-over');
  const id = ev.dataTransfer.getData('text/plain');
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.status = newStatus;
    const wasDone = task.completed;
    task.completed = newStatus === 'done';
    if (task.completed && !wasDone) { addXP(20); triggerConfetti(); }
    logActivity(`"${task.title}" → ${newStatus} holatiga o'tkazildi`);
    saveState();
    renderAll();
  }
}

function renderCalendarView() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const monthNames = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
  document.getElementById('calendarMonthTitle').textContent = `${monthNames[month]} ${year}`;
  const firstDay = new Date(year, month, 1).getDay();
  const startOffset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let html = '';
  for (let i = 0; i < startOffset; i++) html += `<div class="min-h-[90px] rounded-xl bg-slate-50/50 dark:bg-slate-800/20"></div>`;
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayTasks = state.tasks.filter(t => t.dueDate === dateStr);
    const isToday = dateStr === todayStr;
    html += `
      <div onclick="openTaskModalWithDate('${dateStr}')" class="min-h-[95px] p-1.5 rounded-xl border ${isToday ? 'border-accent-500 bg-accent-50/30 dark:bg-accent-950/20' : 'border-slate-100 dark:border-slate-800'} cursor-pointer">
        <span class="text-xs font-bold ${isToday ? 'text-accent-600' : 'text-slate-500'}">${day}</span>
        <div class="space-y-1 mt-1">
          ${dayTasks.map(t => `<div onclick="event.stopPropagation(); openTaskModal('${t.id}')" class="text-[10px] px-1.5 py-0.5 rounded truncate font-medium ${t.completed ? 'bg-slate-200 text-slate-400 line-through' : 'bg-accent-600 text-white'}">${escapeHtml(t.title)}</div>`).join('')}
        </div>
      </div>
    `;
  }
  document.getElementById('calendarGrid').innerHTML = html;
}
function changeCalendarMonth(d) { calendarDate.setMonth(calendarDate.getMonth() + d); renderCalendarView(); }
function resetCalendarMonth() { calendarDate = new Date(); renderCalendarView(); }

function renderMatrixView() {
  const active = getFilteredTasks().filter(t => !t.completed);
  const q1 = [], q2 = [], q3 = [], q4 = [];
  active.forEach(t => {
    const urgent = t.dueDate && t.dueDate <= tomorrowStr;
    const imp = t.priority === 'high' || t.starred;
    if (imp && urgent) q1.push(t);
    else if (imp && !urgent) q2.push(t);
    else if (!imp && urgent) q3.push(t);
    else q4.push(t);
  });
  const fill = (list, el, cnt) => {
    document.getElementById(cnt).textContent = list.length;
    document.getElementById(el).innerHTML = list.length ? list.map(t => `<div onclick="openTaskModal('${t.id}')" class="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 text-xs font-medium flex justify-between cursor-pointer"><span class="truncate">${escapeHtml(t.title)}</span><button onclick="event.stopPropagation(); toggleTaskComplete('${t.id}')" class="text-slate-400 hover:text-emerald-500"><i data-lucide="check-circle" class="w-4 h-4"></i></button></div>`).join('') : `<p class="text-xs text-slate-400 italic py-4 text-center">Bo'sh</p>`;
  };
  fill(q1, 'matrix-q1', 'matrix-count-q1');
  fill(q2, 'matrix-q2', 'matrix-count-q2');
  fill(q3, 'matrix-q3', 'matrix-count-q3');
  fill(q4, 'matrix-q4', 'matrix-count-q4');
}

function renderTimelineView() {
  const sorted = [...state.tasks].filter(t => t.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const el = document.getElementById('timelineContainer');
  if (!sorted.length) {
    el.innerHTML = `<p class="text-xs text-slate-400">Muddati belgilangan vazifalar yo'q.</p>`;
    return;
  }
  el.innerHTML = sorted.map(t => `
    <div class="relative pb-4">
      <span class="w-3.5 h-3.5 rounded-full ${t.completed ? 'bg-emerald-500' : 'bg-accent-600'} absolute -left-[31px] top-1 ring-4 ring-white dark:ring-slate-900"></span>
      <div class="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-800">
        <div class="flex items-center justify-between text-xs font-bold text-accent-600 mb-1">
          <span>${t.dueDate} ${t.dueTime ? '• ' + t.dueTime : ''}</span>
          <span class="text-[11px] text-slate-400">${t.completed ? 'Bajarilgan' : 'Kutilmoqda'}</span>
        </div>
        <h4 onclick="openTaskModal('${t.id}')" class="font-semibold text-sm cursor-pointer hover:underline">${escapeHtml(t.title)}</h4>
      </div>
    </div>
  `).join('');
}

function renderAnalyticsView() {
  const total = state.tasks.length;
  const completed = state.tasks.filter(t => t.completed).length;
  const rate = total ? Math.round((completed / total) * 100) : 0;
  const totalBudget = state.tasks.reduce((sum, t) => sum + (Number(t.budget) || 0), 0);

  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-rate').textContent = `${rate}%`;
  document.getElementById('stat-budget').textContent = `${totalBudget.toLocaleString()} so'm`;
  document.getElementById('stat-xp').textContent = `${state.xp} XP`;

  document.getElementById('analyticsCategoryBars').innerHTML = state.categories.map(cat => {
    const count = state.tasks.filter(t => t.category === cat.id).length;
    const pct = total ? Math.round((count / total) * 100) : 0;
    return `<div><div class="flex justify-between text-xs font-medium mb-1"><span>${escapeHtml(cat.name)}</span><span>${count} ta (${pct}%)</span></div><div class="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:${pct}%; background-color:${cat.color}"></div></div></div>`;
  }).join('');

  const priorities = [
    { key: 'high', label: 'Yuqori', color: 'bg-rose-500' },
    { key: 'medium', label: "O'rta", color: 'bg-amber-500' },
    { key: 'low', label: 'Past', color: 'bg-emerald-500' }
  ];
  document.getElementById('analyticsPriorityBars').innerHTML = priorities.map(p => {
    const count = state.tasks.filter(t => t.priority === p.key).length;
    const pct = total ? Math.round((count / total) * 100) : 0;
    return `<div><div class="flex justify-between text-xs font-medium mb-1"><span>${p.label}</span><span>${count} ta (${pct}%)</span></div><div class="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"><div class="h-full ${p.color}" style="width:${pct}%"></div></div></div>`;
  }).join('');
}

// ==================== HISOBOT SHAKLLANTIRISH, TELEGRAM VA .TXT EKSPORT ====================
function getReportMetrics() {
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter(t => t.completed);
  const completedCount = completedTasks.length;
  const pendingCount = totalTasks - completedCount;
  const completionRate = totalTasks ? Math.round((completedCount / totalTasks) * 100) : 0;

  const totalBudget = state.tasks.reduce((sum, t) => sum + (Number(t.budget) || 0), 0);
  const completedBudget = completedTasks.reduce((sum, t) => sum + (Number(t.budget) || 0), 0);
  const pomodoros = state.pomodorosCompleted || 0;
  const focusMinutes = pomodoros * 25;
  const xp = state.xp || 0;
  const level = Math.floor(xp / 100) + 1;

  return {
    totalTasks,
    completedTasks,
    completedCount,
    pendingCount,
    completionRate,
    totalBudget,
    completedBudget,
    pomodoros,
    focusMinutes,
    xp,
    level
  };
}

function generateSummaryReport() {
  const m = getReportMetrics();
  const completedTitles = m.completedCount
    ? m.completedTasks.slice(0, 5).map(t => `  - ${t.title}`).join('\n')
    : "  - Hozircha bajarilgan vazifa yo'q";

  return [
    `📊 TaskFlow Pro UZ — Qisqa hisobot (${todayStr})`,
    `• Vazifalar: ${m.completedCount}/${m.totalTasks} bajarildi (${m.completionRate}%), ${m.pendingCount} ta kutilmoqda`,
    `• Byudjet: ${m.completedBudget.toLocaleString()} so'm bajarilgan / ${m.totalBudget.toLocaleString()} so'm jami`,
    `• Fokus (Pomodoro): ${m.pomodoros} sessiya (~${m.focusMinutes} daqiqa)`,
    `• Daraja va XP: ${m.level}-daraja (${m.xp} XP)`,
    `✅ So'nggi bajarilgan vazifalar:\n${completedTitles}`
  ].join('\n');
}

function generateTelegramReport() {
  const m = getReportMetrics();
  const completedTitles = m.completedCount
    ? m.completedTasks.slice(0, 5).map(t => `✔️ ${t.title}`).join('\n')
    : "▫️ Hozircha bajarilgan vazifa yo'q";

  return [
    `🚀 *TaskFlow Pro UZ — Kunlik / Haftalik Hisobot*`,
    `📅 Sana: \`${todayStr}\``,
    ``,
    `📌 *Vazifalar:* *${m.completedCount}* / ${m.totalTasks} bajarildi (*${m.completionRate}%*)`,
    `⏳ *Kutilayotgan vazifalar:* ${m.pendingCount} ta`,
    `💰 *Byudjet:* *${m.completedBudget.toLocaleString()} so'm* (bajarilgan) / ${m.totalBudget.toLocaleString()} so'm (jami)`,
    `🍅 *Pomodoro fokus:* *${m.pomodoros} sessiya* (~${m.focusMinutes} daqiqa)`,
    `🏆 *Daraja:* ${m.level}-daraja (*${m.xp} XP*)`,
    ``,
    `✅ *Bajarilgan ishlar:*`,
    completedTitles
  ].join('\n');
}

async function writeTextToClipboard(text, successMessage, logMessage) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const tempArea = document.createElement('textarea');
      tempArea.value = text;
      tempArea.style.position = 'fixed';
      tempArea.style.opacity = '0';
      document.body.appendChild(tempArea);
      tempArea.select();
      document.execCommand('copy');
      document.body.removeChild(tempArea);
    }

    logActivity(logMessage);
    saveState();
    renderActivityLog();
    showToast(successMessage);
  } catch (err) {
    showToast("Nusxalashda xatolik yuz berdi!");
  }
}

function copySummaryReport() {
  writeTextToClipboard(
    generateSummaryReport(),
    "Hisobot matni nusxalandi!",
    "Qisqa hisobot matni nusxalandi"
  );
}

function copyTelegramReport() {
  writeTextToClipboard(
    generateTelegramReport(),
    "Telegram formatidagi hisobot nusxalandi!",
    "Telegram hisobot matni nusxalandi"
  );
}

function downloadSummaryReportTxt() {
  const reportText = generateSummaryReport();
  const blob = new Blob(["\uFEFF" + reportText], { type: 'text/plain;charset=utf-8;' });
  downloadBlob(blob, `TaskFlow_Hisobot_${todayStr}.txt`);
  logActivity("Hisobot .TXT fayl ko'rinishida yuklandi");
  saveState();
  renderActivityLog();
  showToast(".TXT hisobot fayli yuklandi!");
}

function moveToTrash(id) {
  const idx = state.tasks.findIndex(t => t.id === id);
  if (idx === -1) return;
  const [removed] = state.tasks.splice(idx, 1);
  removed.deletedAt = Date.now();
  state.trash.unshift(removed);
  selectedTaskIds.delete(id);
  updateBulkBar();
  logActivity(`"${removed.title}" savatga tashlandi`);
  saveState();
  renderAll();
  showToast("Vazifa savatga o'tkazildi");
}

function renderTrashView() {
  const el = document.getElementById('trashList');
  if (!state.trash.length) {
    el.innerHTML = `<div class="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-xs text-slate-400">Savat bo'sh</div>`;
    return;
  }
  el.innerHTML = state.trash.map(t => `
    <div class="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
      <div>
        <h4 class="font-semibold text-sm">${escapeHtml(t.title)}</h4>
        <p class="text-[11px] text-slate-400">Kategoriya: ${t.category}</p>
      </div>
      <div class="flex items-center gap-2">
        <button onclick="restoreFromTrash('${t.id}')" class="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-600 hover:bg-emerald-100 text-xs font-semibold">Tiklash</button>
        <button onclick="permanentDelete('${t.id}')" class="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold">Butunlay o'chirish</button>
      </div>
    </div>
  `).join('');
}

function restoreFromTrash(id) {
  const idx = state.trash.findIndex(t => t.id === id);
  if (idx === -1) return;
  const [item] = state.trash.splice(idx, 1);
  state.tasks.unshift(item);
  logActivity(`"${item.title}" savatdan tiklandi`);
  saveState();
  renderAll();
  showToast("Vazifa tiklandi");
}

function permanentDelete(id) {
  state.trash = state.trash.filter(t => t.id !== id);
  saveState();
  renderAll();
}

function emptyTrash() {
  state.trash = [];
  saveState();
  renderAll();
  showToast("Savat tozalandi");
}

function openTemplatesModal() {
  document.getElementById('templatesList').innerHTML = projectTemplates.map(tpl => `
    <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-3">
      <div>
        <h4 class="font-bold text-sm">${escapeHtml(tpl.title)}</h4>
        <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(tpl.desc)}</p>
        <span class="text-[11px] text-accent-600 font-medium mt-1 inline-block">${tpl.subtasks.length} ta kichik qadam</span>
      </div>
      <button onclick="applyTemplate('${tpl.id}')" class="px-3.5 py-2 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-semibold shrink-0">Qo'llash</button>
    </div>
  `).join('');
  document.getElementById('templatesModal').classList.remove('hidden');
  document.getElementById('templatesModal').classList.add('flex');
}

function closeTemplatesModal() {
  document.getElementById('templatesModal').classList.add('hidden');
  document.getElementById('templatesModal').classList.remove('flex');
}

function applyTemplate(tplId) {
  const tpl = projectTemplates.find(x => x.id === tplId);
  if (!tpl) return;
  state.tasks.unshift({
    id: 't_' + Date.now(),
    title: tpl.title,
    desc: tpl.desc,
    category: tpl.category,
    priority: tpl.priority,
    status: 'todo',
    dueDate: todayStr,
    dueTime: '',
    recurring: 'none',
    estimate: 45,
    budget: tpl.budget || 0,
    link: '',
    tags: ['shablon'],
    starred: false,
    completed: false,
    subtasks: tpl.subtasks.map((s, i) => ({ id: 's_' + Date.now() + '_' + i, text: s, done: false })),
    comments: [],
    createdAt: Date.now()
  });
  logActivity(`"${tpl.title}" shabloni qo'llandi`);
  addXP(15);
  closeTemplatesModal();
  saveState();
  renderAll();
  showToast("Shablon asosida yangi vazifa yaratildi!");
}

function handleQuickAdd(e) {
  e.preventDefault();
  const input = document.getElementById('quickAddInput');
  let raw = input.value.trim();
  if (!raw) return;

  let priority = 'medium';
  let dueDate = '';
  let dueTime = '';
  const tags = [];

  if (/bugun/i.test(raw)) { dueDate = todayStr; raw = raw.replace(/bugun/gi, ''); }
  if (/ertaga/i.test(raw)) { dueDate = tomorrowStr; raw = raw.replace(/ertaga/gi, ''); }

  const timeMatch = raw.match(/(?:soat\s*)?(\d{1,2}:\d{2})/i);
  if (timeMatch) {
    dueTime = timeMatch[1].padStart(5, '0');
    if (!dueDate) dueDate = todayStr;
    raw = raw.replace(timeMatch[0], '');
  }

  if (/!yuqori/i.test(raw)) { priority = 'high'; raw = raw.replace(/!yuqori/gi, ''); }
  else if (/!past/i.test(raw)) { priority = 'low'; raw = raw.replace(/!past/gi, ''); }

  const tagMatches = raw.match(/#[\w\u0400-\u04FF]+/g);
  if (tagMatches) {
    tagMatches.forEach(t => {
      tags.push(t.replace('#', ''));
      raw = raw.replace(t, '');
    });
  }

  const cleanTitle = raw.replace(/\s+/g, ' ').trim();
  if (!cleanTitle) return;

  state.tasks.unshift({
    id: 't_' + Date.now(),
    title: cleanTitle,
    desc: '',
    category: selectedCategory !== 'all' ? selectedCategory : state.categories[0].id,
    priority,
    status: 'todo',
    dueDate,
    dueTime,
    recurring: 'none',
    estimate: 30,
    budget: 0,
    link: '',
    tags,
    starred: false,
    completed: false,
    subtasks: [],
    comments: [],
    createdAt: Date.now()
  });

  input.value = '';
  logActivity(`"${cleanTitle}" vazifasi yaratildi`);
  addXP(5);
  saveState();
  renderAll();
  showToast("NLP tahlil bilan vazifa qo'shildi (+5 XP)");
}

function toggleTaskComplete(id) {
  const t = state.tasks.find(item => item.id === id);
  if (!t) return;
  t.completed = !t.completed;
  t.status = t.completed ? 'done' : 'todo';
  if (t.completed) {
    addXP(20);
    triggerConfetti();
    logActivity(`"${t.title}" bajarildi`);
    showToast("Vazifa bajarildi! (+20 XP)");
  }
  saveState();
  renderAll();
}

function toggleStar(id) {
  const t = state.tasks.find(item => item.id === id);
  if (t) { t.starred = !t.starred; saveState(); renderAll(); }
}

function toggleSelectTask(id) {
  if (selectedTaskIds.has(id)) selectedTaskIds.delete(id);
  else selectedTaskIds.add(id);
  updateBulkBar();
  renderListView();
}

function updateBulkBar() {
  const bar = document.getElementById('bulkActionsBar');
  bar.classList.toggle('hidden', selectedTaskIds.size === 0);
  bar.classList.toggle('flex', selectedTaskIds.size > 0);
  document.getElementById('selectedCountText').textContent = `${selectedTaskIds.size} ta tanlandi`;
}

function bulkComplete() {
  state.tasks.forEach(t => { if (selectedTaskIds.has(t.id)) { t.completed = true; t.status = 'done'; } });
  addXP(selectedTaskIds.size * 15);
  clearSelection();
  saveState();
  renderAll();
  triggerConfetti();
}

function bulkDelete() {
  [...selectedTaskIds].forEach(id => moveToTrash(id));
}

function clearSelection() {
  selectedTaskIds.clear();
  updateBulkBar();
  renderListView();
}

function openTaskModal(id = null) {
  const modal = document.getElementById('taskModal');
  document.getElementById('taskCategory').innerHTML = state.categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

  if (id) {
    const t = state.tasks.find(item => item.id === id);
    if (!t) return;
    document.getElementById('modalTitle').textContent = "Vazifani tahrirlash";
    document.getElementById('taskId').value = t.id;
    document.getElementById('taskTitle').value = t.title;
    document.getElementById('taskDesc').value = t.desc || '';
    document.getElementById('taskCategory').value = t.category;
    document.getElementById('taskPriority').value = t.priority;
    document.getElementById('taskStatus').value = t.status || (t.completed ? 'done' : 'todo');
    document.getElementById('taskDueDate').value = t.dueDate || '';
    document.getElementById('taskRecurring').value = t.recurring || 'none';
    document.getElementById('taskEstimate').value = t.estimate || '';
    document.getElementById('taskBudget').value = t.budget || '';
    document.getElementById('taskLink').value = t.link || '';
    document.getElementById('taskTags').value = (t.tags || []).join(', ');
    modalSubtasks = JSON.parse(JSON.stringify(t.subtasks || []));
    modalComments = JSON.parse(JSON.stringify(t.comments || []));
    document.getElementById('modalCommentsSection').classList.remove('hidden');
  } else {
    document.getElementById('modalTitle').textContent = "Yangi vazifa yaratish";
    document.getElementById('taskForm').reset();
    document.getElementById('taskId').value = '';
    modalSubtasks = [];
    modalComments = [];
    document.getElementById('modalCommentsSection').classList.add('hidden');
  }

  renderModalSubtasks();
  renderModalComments();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  lucide.createIcons();
}

function openTaskModalWithDate(dateStr) { openTaskModal(); document.getElementById('taskDueDate').value = dateStr; }
function closeTaskModal() { document.getElementById('taskModal').classList.add('hidden'); document.getElementById('taskModal').classList.remove('flex'); }

function addSubtaskInModal() {
  const inp = document.getElementById('newSubtaskInput');
  if (!inp.value.trim()) return;
  modalSubtasks.push({ id: 'sub_' + Date.now(), text: inp.value.trim(), done: false });
  inp.value = '';
  renderModalSubtasks();
}

function renderModalSubtasks() {
  document.getElementById('modalSubtaskList').innerHTML = modalSubtasks.map((s, i) => `
    <div class="flex items-center justify-between bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-lg text-xs">
      <label class="flex items-center gap-2 cursor-pointer flex-1">
        <input type="checkbox" ${s.done ? 'checked' : ''} onchange="modalSubtasks[${i}].done = this.checked" class="rounded text-accent-600">
        <span class="${s.done ? 'line-through text-slate-400' : ''}">${escapeHtml(s.text)}</span>
      </label>
      <button type="button" onclick="modalSubtasks.splice(${i},1); renderModalSubtasks()" class="text-slate-400 hover:text-rose-500"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>
    </div>
  `).join('');
  lucide.createIcons();
}

function addCommentInModal() {
  const inp = document.getElementById('newCommentInput');
  if (!inp.value.trim()) return;
  const now = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
  modalComments.push({ text: inp.value.trim(), time: `Bugun, ${now}` });
  inp.value = '';
  renderModalComments();
}

function renderModalComments() {
  document.getElementById('modalCommentList').innerHTML = modalComments.map(c => `
    <div class="bg-white dark:bg-slate-900 p-2 rounded-lg text-xs border border-slate-100 dark:border-slate-800">
      <p>${escapeHtml(c.text)}</p><span class="text-[10px] text-slate-400">${c.time}</span>
    </div>
  `).join('');
}

function saveTaskFromModal(e) {
  e.preventDefault();
  const id = document.getElementById('taskId').value;
  const status = document.getElementById('taskStatus').value;
  const tagsRaw = document.getElementById('taskTags').value;

  const data = {
    title: document.getElementById('taskTitle').value.trim(),
    desc: document.getElementById('taskDesc').value.trim(),
    category: document.getElementById('taskCategory').value,
    priority: document.getElementById('taskPriority').value,
    status,
    completed: status === 'done',
    dueDate: document.getElementById('taskDueDate').value,
    recurring: document.getElementById('taskRecurring').value,
    estimate: parseInt(document.getElementById('taskEstimate').value) || 0,
    budget: parseInt(document.getElementById('taskBudget').value) || 0,
    link: document.getElementById('taskLink').value.trim(),
    tags: tagsRaw ? tagsRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
    subtasks: modalSubtasks,
    comments: modalComments
  };

  if (id) {
    const idx = state.tasks.findIndex(t => t.id === id);
    if (idx !== -1) state.tasks[idx] = { ...state.tasks[idx], ...data };
    logActivity(`"${data.title}" tahrirlandi`);
  } else {
    state.tasks.unshift({ id: 't_' + Date.now(), starred: false, createdAt: Date.now(), ...data });
    logActivity(`"${data.title}" qo'shildi`);
    addXP(10);
  }

  closeTaskModal();
  saveState();
  renderAll();
  showToast("Saqlandi!");
}

function requestNotificationPermission() {
  if (!('Notification' in window)) return showToast("Brauzer bildirishnomalarni qo'llamaydi");
  Notification.requestPermission().then(perm => {
    showToast(perm === 'granted' ? "Bildirishnomalar yoqildi!" : "Ruxsat berilmadi");
  });
}

function sendBrowserNotification(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body });
  }
}

function setTimerMode(mode) {
  pauseTimer();
  timerMode = mode;
  timerSeconds = mode === 'focus' ? 25 * 60 : mode === 'short' ? 5 * 60 : 15 * 60;
  document.querySelectorAll('.timer-mode-btn').forEach(b => { b.classList.remove('bg-white', 'dark:bg-slate-800', 'shadow-xs'); b.classList.add('text-slate-500'); });
  const active = document.getElementById(`tmode-${mode}`);
  active.classList.add('bg-white', 'dark:bg-slate-800', 'shadow-xs');
  active.classList.remove('text-slate-500');
  updateTimerDisplay();
}

function toggleTimer() { isTimerRunning ? pauseTimer() : startTimer(); }

function startTimer() {
  isTimerRunning = true;
  document.getElementById('timerToggleBtn').innerHTML = `<i data-lucide="pause" class="w-3.5 h-3.5"></i> To'xtatish`;
  lucide.createIcons();
  timerInterval = setInterval(() => {
    if (timerSeconds > 0) { timerSeconds--; updateTimerDisplay(); }
    else {
      pauseTimer();
      if (timerMode === 'focus') {
        state.pomodorosCompleted++;
        addXP(25);
        sendBrowserNotification("TaskFlow Pro", "Fokus sessiyasi yakunlandi! (+25 XP)");
        saveState();
        renderAll();
      }
    }
  }, 1000);
}

function pauseTimer() {
  isTimerRunning = false;
  clearInterval(timerInterval);
  document.getElementById('timerToggleBtn').innerHTML = `<i data-lucide="play" class="w-3.5 h-3.5"></i> Boshlash`;
  lucide.createIcons();
}

function resetTimer() { setTimerMode(timerMode); }

function updateTimerDisplay() {
  const m = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const s = String(timerSeconds % 60).padStart(2, '0');
  document.getElementById('timerDisplay').textContent = `${m}:${s}`;
  document.getElementById('headerTimerDisplay').textContent = `${m}:${s}`;
  document.getElementById('pomodoroSessionCount').textContent = `${state.pomodorosCompleted} sessiya`;
}

function focusOnTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  activeFocusTaskId = id;
  document.getElementById('activeFocusTaskName').textContent = `Fokus: ${t.title}`;
  setTimerMode('focus');
  startTimer();
}

function renderHabits() {
  document.getElementById('habitList').innerHTML = state.habits.map(h => `
    <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800">
      <button onclick="toggleHabit('${h.id}')" class="flex items-center gap-2 text-left flex-1 min-w-0">
        <span class="w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${h.doneToday ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600'}">${h.doneToday ? '<i data-lucide="check" class="w-3 h-3"></i>' : ''}</span>
        <span class="text-xs font-medium truncate ${h.doneToday ? 'line-through text-slate-400' : ''}">${escapeHtml(h.name)}</span>
      </button>
      <span class="text-[11px] font-bold text-amber-500 ml-2">🔥 ${h.streak}</span>
    </div>
  `).join('');
}

function toggleHabit(id) {
  const h = state.habits.find(x => x.id === id);
  if (!h) return;
  h.doneToday = !h.doneToday;
  h.streak += h.doneToday ? 1 : -1;
  if (h.doneToday) addXP(10);
  saveState();
  renderAll();
}

function addNewHabitPrompt() {
  const name = prompt("Yangi kundalik odat nomi:");
  if (name && name.trim()) {
    state.habits.push({ id: 'h_' + Date.now(), name: name.trim(), doneToday: false, streak: 0 });
    saveState();
    renderAll();
  }
}

function saveScratchpad() {
  state.scratchpad = document.getElementById('quickScratchpad').value;
  saveState();
}

function renderActivityLog() {
  document.getElementById('activityLogList').innerHTML = state.activityLog.slice(0, 8).map(item => `
    <div class="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
      <p class="text-slate-600 dark:text-slate-300 leading-snug">${escapeHtml(item.text)}</p>
      <span class="text-[10px] text-slate-400">${item.time}</span>
    </div>
  `).join('');
}

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.view-section').forEach(s => s.classList.add('hidden'));
  document.getElementById(`view-${view}`).classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(b => {
    const active = b.dataset.view === view;
    b.className = active
      ? 'nav-btn w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium bg-accent-50 text-accent-600 dark:bg-accent-500/10 dark:text-accent-500'
      : 'nav-btn w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60';
  });

  const map = {
    list: ["Vazifalar ro'yxati", "NLP qo'llab-quvvatlovchi barcha vazifalar"],
    kanban: ["Kanban doskasi", "Bosqichlar bo'yicha boshqaruv"],
    calendar: ["Kalendar reja", "Sanalar bo'yicha ko'rinish"],
    matrix: ["Eyzenxauer matritsasi", "Muhimlik va shoshilinchlik tahlili"],
    timeline: ["Vaqt shkalasi", "Xronologik ketma-ketlik"],
    analytics: ["Analitika & Byudjet", "Statistika va xarajatlar hisoboti"],
    trash: ["Savat", "O'chirilgan vazifalarni tiklash"]
  };
  document.getElementById('viewTitle').textContent = map[view][0];
  document.getElementById('viewSubtitle').textContent = map[view][1];
  toggleSidebar(false);
  renderAll();
}

function setQuickFilter(f) {
  quickFilter = f;
  selectedCategory = 'all';
  if (['analytics', 'calendar', 'trash', 'timeline'].includes(currentView)) switchView('list');
  else renderAll();
}

function selectCategoryFilter(catId) {
  selectedCategory = selectedCategory === catId ? 'all' : catId;
  quickFilter = 'all';
  renderAll();
}

function renderSidebarCategories() {
  document.getElementById('categoryListSidebar').innerHTML = state.categories.map(cat => {
    const cnt = state.tasks.filter(t => t.category === cat.id && !t.completed).length;
    const active = selectedCategory === cat.id;
    return `<button onclick="selectCategoryFilter('${cat.id}')" class="w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium ${active ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'}"><span class="flex items-center gap-2.5 truncate"><span class="w-2.5 h-2.5 rounded-full" style="background-color:${cat.color}"></span><span class="truncate">${escapeHtml(cat.name)}</span></span><span class="text-xs text-slate-400">${cnt}</span></button>`;
  }).join('');
}

function openCategoryModal() {
  const name = prompt("Yangi kategoriya nomi:");
  if (!name || !name.trim()) return;
  const colors = ['#6366f1', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6'];
  state.categories.push({ id: 'cat_' + Date.now(), name: name.trim(), color: colors[state.categories.length % colors.length] });
  saveState();
  renderAll();
}

function updateCounts() {
  document.getElementById('count-all').textContent = state.tasks.length;
  document.getElementById('count-today').textContent = state.tasks.filter(t => t.dueDate === todayStr).length;
  document.getElementById('count-starred').textContent = state.tasks.filter(t => t.starred).length;
  document.getElementById('count-overdue').textContent = state.tasks.filter(t => t.dueDate && t.dueDate < todayStr && !t.completed).length;
  document.getElementById('count-completed').textContent = state.tasks.filter(t => t.completed).length;
  document.getElementById('count-trash').textContent = state.trash.length;
}

function addXP(a) { state.xp += a; }

function updateGamificationUI() {
  const lvl = Math.floor(state.xp / 100) + 1;
  const cur = state.xp % 100;
  const ranks = ["Boshlovchi", "Izlanuvchi", "Rejalashtiruvchi", "Usta", "Lider", "Grandmaster"];
  document.getElementById('userLevelBadge').textContent = `${lvl}-daraja`;
  document.getElementById('userRankTitle').textContent = ranks[Math.min(lvl - 1, ranks.length - 1)];
  document.getElementById('xpProgressBar').style.width = `${cur}%`;
  document.getElementById('xpText').textContent = `${cur} / 100 XP`;
  document.getElementById('streakCount').textContent = state.streak;
}

function exportData(format) {
  if (format === 'json') {
    downloadBlob(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }), `TaskFlow_v2_${todayStr}.json`);
  } else {
    const rows = [["Sarlavha", "Kategoriya", "Ustuvorlik", "Muddat", "Byudjet", "Bajarilgan"], ...state.tasks.map(t => [`"${t.title.replace(/"/g, '""')}"`, t.category, t.priority, t.dueDate || '', t.budget || 0, t.completed ? 'Ha' : "Yo'q"])];
    downloadBlob(new Blob(["\uFEFF" + rows.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' }), `TaskFlow_v2_${todayStr}.csv`);
  }
}

function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
}

function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const p = JSON.parse(ev.target.result);
      if (p.tasks) { state = { ...state, ...p }; saveState(); renderAll(); showToast("Import bajarildi!"); }
    } catch { showToast("Xato fayl!"); }
  };
  r.readAsText(file);
}

function toggleDarkMode() { state.darkMode = !state.darkMode; document.documentElement.classList.toggle('dark', state.darkMode); saveState(); }
function setAccentTheme(t) { state.accentTheme = t; document.documentElement.setAttribute('data-theme', t); saveState(); }
function toggleSidebar(open) {
  document.getElementById('sidebar').classList.toggle('-translate-x-full', !open);
  document.getElementById('sidebarOverlay').classList.toggle('hidden', !open);
}
function toggleRightPanel() { document.getElementById('rightPanel').scrollIntoView({ behavior: 'smooth' }); }
function clearSearch() { document.getElementById('globalSearch').value = ''; renderAll(); }
function openShortcutsModal() { document.getElementById('shortcutsModal').classList.remove('hidden'); document.getElementById('shortcutsModal').classList.add('flex'); }
function closeShortcutsModal() { document.getElementById('shortcutsModal').classList.add('hidden'); document.getElementById('shortcutsModal').classList.remove('flex'); }

function showToast(msg) {
  const c = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-lg border border-slate-700 fade-in';
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function triggerConfetti() { if (typeof confetti === 'function') confetti({ particleCount: 55, spread: 65, origin: { y: 0.7 } }); }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }

document.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
    if (e.key === 'Escape') document.activeElement.blur();
    return;
  }
  if (e.key.toLowerCase() === 'n') { e.preventDefault(); openTaskModal(); }
  if (e.key === '/') { e.preventDefault(); document.getElementById('globalSearch').focus(); }
  if (e.key === 'Escape') { closeTaskModal(); closeShortcutsModal(); closeTemplatesModal(); }
  if (e.key === '1') switchView('list');
  if (e.key === '2') switchView('kanban');
  if (e.key === '3') switchView('calendar');
  if (e.key === '4') switchView('matrix');
  if (e.key === '5') switchView('timeline');
  if (e.key === '6') switchView('analytics');
});

loadState();
updateTimerDisplay();
renderAll();