/* ============================================
   FOCUS — Daily Productivity Dashboard
   app.js — Core Application Logic
   ============================================ */

'use strict';

// ─────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────
const STATE_KEY = 'focus_state_v2';
const HISTORY_KEY = 'focus_history_v2';
const SETTINGS_KEY = 'focus_settings_v1';

let state = {
  tasks: [],
  currentStreak: 0,
  longestStreak: 0,
  lastCompletedDate: null,
  lastCheckedDate: null,
  editingTaskId: null,
};

let history = []; // [{date, completed, total, success}]

let settings = {
  scriptUrl: '',
  userEmail: '',
  recurringTasks: [
    { title: 'Morning Walk', category: 'Health', priority: 'high', timeEst: 30 },
    { title: 'Cooking', category: 'Personal', priority: 'medium', timeEst: 35 },
    { title: 'Learning Session', category: 'Learning', priority: 'high', timeEst: 60 },
    { title: 'Project Work', category: 'Work', priority: 'high', timeEst: 90 },
  ]
};

let currentFilter = 'all';
let deadlineCheckInterval = null;
let countdownInterval = null;
let hasTriggeredDeadline = false;

// ─────────────────────────────────────────────
// QUOTES
// ─────────────────────────────────────────────
const QUOTES = [
  { text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", author: "Aristotle" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Small disciplines repeated with consistency every day lead to great achievements gained slowly over time.", author: "John C. Maxwell" },
  { text: "Motivation gets you going. Discipline keeps you growing.", author: "John C. Maxwell" },
  { text: "Do something today that your future self will thank you for.", author: "Sean Patrick Flanery" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
  { text: "Success is the sum of small efforts repeated day in and day out.", author: "Robert Collier" },
  { text: "A year from now you'll wish you had started today.", author: "Karen Lamb" },
  { text: "The future depends on what you do today.", author: "Mahatma Gandhi" },
  { text: "You will never always be motivated. You have to learn to be disciplined.", author: "Unknown" },
  { text: "Either you run the day or the day runs you.", author: "Jim Rohn" },
  { text: "Push yourself, because no one else is going to do it for you.", author: "Unknown" },
  { text: "Great things never come from comfort zones.", author: "Unknown" },
  { text: "Dream it. Wish it. Do it.", author: "Unknown" },
  { text: "Wake up with determination. Go to bed with satisfaction.", author: "Unknown" },
  { text: "The only bad workout is the one that didn't happen.", author: "Unknown" },
  { text: "Your only limit is your mind.", author: "Unknown" },
  { text: "Hard work beats talent when talent doesn't work hard.", author: "Tim Notke" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "Act as if what you do makes a difference. It does.", author: "William James" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "Strive for progress, not perfection.", author: "Unknown" },
  { text: "You are capable of more than you know.", author: "Unknown" },
  { text: "Every day is a chance to be better than yesterday.", author: "Unknown" },
  { text: "Consistency is more important than perfection.", author: "Unknown" },
  { text: "The difference between ordinary and extraordinary is practice.", author: "Vladimir Horowitz" },
  { text: "Today's actions are tomorrow's results.", author: "Unknown" },
  { text: "Work hard in silence. Let success make the noise.", author: "Frank Ocean" },
  { text: "Energy and persistence conquer all things.", author: "Benjamin Franklin" },
  { text: "Your habits will determine your future.", author: "Jack Canfield" },
];

// ─────────────────────────────────────────────
// STORAGE HELPERS
// ─────────────────────────────────────────────
function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) state = { ...state, ...JSON.parse(raw) };
  } catch (e) { console.warn('State load failed', e); }
}

function saveState() {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) history = JSON.parse(raw);
  } catch (e) { console.warn('History load failed', e); }
}

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-90))); // keep 90 days
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) settings = { ...settings, ...JSON.parse(raw) };
  } catch (e) { console.warn('Settings load failed', e); }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// ─────────────────────────────────────────────
// DATE HELPERS
// ─────────────────────────────────────────────
function todayStr() {
  return new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function getTimeUntil11PM() {
  const now = new Date();
  const deadline = new Date();
  deadline.setHours(23, 0, 0, 0);
  const diff = deadline - now;
  if (diff <= 0) return { total: 0, hours: 0, minutes: 0, seconds: 0, past: true };
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1_000);
  return { total: diff, hours, minutes, seconds, past: false };
}

function isPast11PM() {
  const now = new Date();
  return now.getHours() >= 23;
}

// ─────────────────────────────────────────────
// DAY ROLLOVER — check if it's a new day
// ─────────────────────────────────────────────
function handleDayRollover() {
  const today = todayStr();
  if (state.lastCheckedDate && state.lastCheckedDate !== today) {
    // New day — evaluate yesterday
    evaluatePreviousDay(state.lastCheckedDate);
    // Seed today's recurring tasks
    seedRecurringTasks();
  }
  state.lastCheckedDate = today;
  saveState();
}

function evaluatePreviousDay(dateStr) {
  const yesterdayTasks = state.tasks.filter(t => t.date === dateStr);
  const total = yesterdayTasks.length;
  const completed = yesterdayTasks.filter(t => t.completed).length;
  const success = total > 0 && completed === total;

  // Log history
  history.push({ date: dateStr, completed, total, success });
  saveHistory();

  // Update streak
  if (success) {
    state.currentStreak = (state.currentStreak || 0) + 1;
    state.longestStreak = Math.max(state.longestStreak || 0, state.currentStreak);
    state.lastCompletedDate = dateStr;
  } else {
    if (state.currentStreak > 0) {
      // Send failure email
      sendFailureEmail(dateStr, completed, total);
    }
    state.currentStreak = 0;
  }

  // Remove completed tasks from previous day; keep incomplete ones
  state.tasks = state.tasks.filter(t => t.date !== dateStr || !t.completed);
  // Update dates on carried-over tasks
  state.tasks.forEach(t => { if (t.date === dateStr) t.date = todayStr(); });

  saveState();
}

function seedRecurringTasks() {
  const today = todayStr();
  const existingToday = state.tasks.filter(t => t.date === today);
  
  settings.recurringTasks.forEach(rt => {
    const alreadyExists = existingToday.some(t => t.title === rt.title);
    if (!alreadyExists) {
      state.tasks.push({
        id: generateId(),
        date: today,
        title: rt.title,
        category: rt.category,
        priority: rt.priority,
        timeEst: rt.timeEst || null,
        completed: false,
        recurring: true,
        createdAt: Date.now(),
      });
    }
  });
  saveState();
}

// ─────────────────────────────────────────────
// TASK MANAGEMENT
// ─────────────────────────────────────────────
function generateId() {
  return `t_${Date.now()}_${Math.random().toString(36).slice(2,7)}`;
}

function getTodayTasks() {
  return state.tasks.filter(t => t.date === todayStr());
}

function addTask(taskData) {
  const task = {
    id: generateId(),
    date: todayStr(),
    completed: false,
    createdAt: Date.now(),
    ...taskData,
  };
  state.tasks.push(task);
  if (task.recurring) {
    // Also add to settings recurring
    const exists = settings.recurringTasks.some(r => r.title === task.title);
    if (!exists) {
      settings.recurringTasks.push({
        title: task.title,
        category: task.category,
        priority: task.priority,
        timeEst: task.timeEst,
      });
      saveSettings();
    }
  }
  saveState();
  renderAll();
}

function toggleTask(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  task.completedAt = task.completed ? Date.now() : null;
  saveState();

  if (task.completed) {
    showSuccessAnimation();
    const today = getTodayTasks();
    const allDone = today.every(t => t.completed);
    if (allDone && today.length > 0) {
      setTimeout(() => showAllDoneAnimation(), 900);
    }
  }
  renderAll();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveState();
  renderAll();
}

function editTask(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;
  state.editingTaskId = id;
  document.getElementById('modalTitle').textContent = 'Edit Task';
  document.getElementById('taskTitleInput').value = task.title;
  document.getElementById('taskCategory').value = task.category;
  document.getElementById('taskPriority').value = task.priority;
  document.getElementById('taskTime').value = task.timeEst || '';
  document.getElementById('taskRecurring').checked = task.recurring || false;
  openModal();
}

function saveTask() {
  const title = document.getElementById('taskTitleInput').value.trim();
  if (!title) {
    document.getElementById('taskTitleInput').style.borderColor = '#c0392b';
    document.getElementById('taskTitleInput').focus();
    setTimeout(() => {
      document.getElementById('taskTitleInput').style.borderColor = '';
    }, 1500);
    return;
  }

  const taskData = {
    title,
    category: document.getElementById('taskCategory').value,
    priority: document.getElementById('taskPriority').value,
    timeEst: parseInt(document.getElementById('taskTime').value) || null,
    recurring: document.getElementById('taskRecurring').checked,
  };

  if (state.editingTaskId) {
    const task = state.tasks.find(t => t.id === state.editingTaskId);
    if (task) Object.assign(task, taskData);
    state.editingTaskId = null;
    saveState();
    renderAll();
  } else {
    addTask(taskData);
  }
  closeModal();
}

function loadDefaultTasks() {
  const today = todayStr();
  const existingTitles = state.tasks.filter(t => t.date === today).map(t => t.title);
  settings.recurringTasks.forEach(rt => {
    if (!existingTitles.includes(rt.title)) {
      state.tasks.push({
        id: generateId(),
        date: today,
        title: rt.title,
        category: rt.category,
        priority: rt.priority,
        timeEst: rt.timeEst || null,
        completed: false,
        recurring: true,
        createdAt: Date.now(),
      });
    }
  });
  saveState();
  renderAll();
}

// ─────────────────────────────────────────────
// RENDER
// ─────────────────────────────────────────────
function renderAll() {
  renderTasks();
  renderStats();
  renderHistory();
  updateSetupBanner();
}

function renderTasks() {
  const tasks = getTodayTasks();
  const list = document.getElementById('taskList');
  const empty = document.getElementById('emptyState');
  list.innerHTML = '';

  let filtered = tasks;
  if (currentFilter === 'pending') filtered = tasks.filter(t => !t.completed);
  if (currentFilter === 'done') filtered = tasks.filter(t => t.completed);

  // Sort: pending → high priority first; then done
  filtered.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const pOrder = { high: 0, medium: 1, low: 2 };
    return (pOrder[a.priority] ?? 1) - (pOrder[b.priority] ?? 1);
  });

  if (filtered.length === 0) {
    empty.classList.add('show');
  } else {
    empty.classList.remove('show');
    filtered.forEach((task, i) => {
      const el = buildTaskEl(task);
      el.style.animationDelay = `${i * 0.04}s`;
      list.appendChild(el);
    });
  }
}

function buildTaskEl(task) {
  const div = document.createElement('div');
  div.className = `task-item${task.completed ? ' completed' : ''}`;
  div.dataset.priority = task.priority;

  const catClass = task.category.toLowerCase();
  const catEmoji = { Health: '🏃', Work: '💼', Learning: '📚', Personal: '🌿' }[task.category] || '';
  const timeStr = task.timeEst ? `⏱ ${task.timeEst}m` : '';

  div.innerHTML = `
    <div class="task-check${task.completed ? ' checked' : ''}" onclick="toggleTask('${task.id}')"></div>
    <div class="task-body">
      <div class="task-title-text">${escapeHtml(task.title)}</div>
      <div class="task-meta">
        <span class="task-tag ${catClass}">${catEmoji} ${task.category}</span>
        ${task.priority === 'high' ? '<span class="task-tag" style="background:rgba(192,57,43,0.1);color:#c0392b;">🔴 High</span>' : ''}
        ${task.priority === 'medium' ? '<span class="task-tag" style="background:rgba(230,126,34,0.1);color:#e67e22;">🟡 Med</span>' : ''}
        ${timeStr ? `<span class="task-time">${timeStr}</span>` : ''}
        ${task.recurring ? '<span class="task-tag" style="background:rgba(59,130,246,0.1);color:#1e40af;">↻ Daily</span>' : ''}
      </div>
    </div>
    <div class="task-actions">
      <button class="task-action-btn" onclick="editTask('${task.id}')" title="Edit">✎</button>
      <button class="task-action-btn delete" onclick="deleteTask('${task.id}')" title="Delete">✕</button>
    </div>
  `;
  return div;
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function renderStats() {
  const tasks = getTodayTasks();
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Progress bar
  document.getElementById('progressFill').style.width = `${pct}%`;
  document.getElementById('progressFraction').textContent = `${completed} / ${total}`;
  document.getElementById('progressPct').textContent = `${pct}%`;

  // Streak
  document.getElementById('currentStreak').textContent = state.currentStreak || 0;
  document.getElementById('longestStreak').textContent = state.longestStreak || 0;

  // Daily stats
  document.getElementById('dsCompleted').textContent = completed;
  document.getElementById('dsPending').textContent = total - completed;
  document.getElementById('dsPct').textContent = `${pct}%`;

  // Countdown (done in separate interval)
  updateCountdown();
}

function renderHistory() {
  const list = document.getElementById('historyList');
  const recent = [...history].reverse().slice(0, 7);
  if (recent.length === 0) {
    list.innerHTML = '<p style="color:var(--text-tertiary);font-size:0.85rem;text-align:center;padding:20px 0;">No history yet. Complete your first day!</p>';
    return;
  }
  list.innerHTML = recent.map(h => {
    const pct = h.total > 0 ? Math.round((h.completed / h.total) * 100) : 0;
    return `
      <div class="history-item">
        <div class="history-dot ${h.success ? 'success' : 'fail'}"></div>
        <span class="history-date">${formatDate(h.date)}</span>
        <span class="history-pct">${h.completed}/${h.total}</span>
        <span class="history-badge ${h.success ? 'success' : 'fail'}">${h.success ? '✓ Done' : '✗ Missed'}</span>
      </div>
    `;
  }).join('');
}

// ─────────────────────────────────────────────
// COUNTDOWN & DEADLINE
// ─────────────────────────────────────────────
function updateCountdown() {
  const time = getTimeUntil11PM();
  const card = document.getElementById('timerCard');
  const icon = document.getElementById('timerIcon');
  const value = document.getElementById('countdown');
  const dsTime = document.getElementById('dsTime');

  const tasks = getTodayTasks();
  const hasPending = tasks.some(t => !t.completed);

  if (time.past) {
    value.textContent = 'Past';
    dsTime.textContent = '—';
    card.classList.remove('warning');
    if (hasPending) {
      card.classList.add('danger');
      icon.textContent = '🚨';
    }
    return;
  }

  const label = time.hours > 0
    ? `${time.hours}h ${time.minutes}m`
    : `${time.minutes}m ${time.seconds}s`;

  value.textContent = label;
  dsTime.textContent = label;

  // Warning states
  card.classList.remove('warning', 'danger');
  icon.textContent = '⏱';

  if (hasPending) {
    if (time.total <= 2 * 60 * 60 * 1000) { // 2h
      card.classList.add('warning');
      icon.textContent = '⚠️';
    }
    if (time.total <= 60 * 60 * 1000) { // 1h
      card.classList.remove('warning');
      card.classList.add('danger');
      icon.textContent = '🚨';
    }
  }
}

function startCountdown() {
  if (countdownInterval) clearInterval(countdownInterval);
  countdownInterval = setInterval(updateCountdown, 1000);
}

function checkDeadline() {
  if (!isPast11PM() || hasTriggeredDeadline) return;

  const tasks = getTodayTasks();
  const pending = tasks.filter(t => !t.completed);
  if (pending.length === 0) return;

  hasTriggeredDeadline = true;
  evaluatePreviousDay(todayStr());
  sendFailureEmail(todayStr(), tasks.length - pending.length, tasks.length);
  renderAll();
}

// ─────────────────────────────────────────────
// EMAIL (via Google Apps Script)
// ─────────────────────────────────────────────
function sendEmail(payload) {
  if (!settings.scriptUrl || !settings.userEmail) return;
  fetch(settings.scriptUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, email: settings.userEmail }),
  }).catch(e => console.warn('Email send failed', e));
}

function sendFailureEmail(date, completed, total) {
  sendEmail({
    type: 'failure',
    date,
    completed,
    total,
    streak: state.currentStreak,
    subject: '🚨 Task Failure Alert — Focus',
    message: `You missed your task deadline on ${formatDate(date)}. ${completed} of ${total} tasks were completed. Your streak has been broken. Review your priorities tomorrow.`,
  });
}

function sendWeeklyReport() {
  const last7 = history.slice(-7);
  const totalTasks = last7.reduce((s, d) => s + d.total, 0);
  const completedTasks = last7.reduce((s, d) => s + d.completed, 0);
  const rate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const rating = rate >= 90 ? 'A' : rate >= 75 ? 'B' : rate >= 50 ? 'C' : 'D';

  sendEmail({
    type: 'weekly',
    subject: `📊 Weekly Report — Focus (Rating: ${rating})`,
    completed: completedTasks,
    total: totalTasks,
    rate,
    rating,
    streak: state.currentStreak,
    longestStreak: state.longestStreak,
    days: last7.length,
  });
}

// ─────────────────────────────────────────────
// ANIMATIONS
// ─────────────────────────────────────────────
function showSuccessAnimation() {
  const overlay = document.getElementById('successOverlay');
  overlay.classList.add('show');
  launchConfetti();
  setTimeout(() => overlay.classList.remove('show'), 900);
}

function showAllDoneAnimation() {
  document.getElementById('allDoneOverlay').classList.add('show');
  launchConfetti(80);
}

function launchConfetti(count = 30) {
  const colors = ['#52b788','#2d6a4f','#b7e4c7','#ffd166','#ef476f','#06d6a0','#118ab2'];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-particle';
    el.style.cssText = `
      left: ${Math.random() * 100}vw;
      top: ${Math.random() * 30}vh;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      width: ${4 + Math.random() * 8}px;
      height: ${4 + Math.random() * 8}px;
      border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
      animation-duration: ${0.8 + Math.random() * 1.4}s;
      animation-delay: ${Math.random() * 0.4}s;
    `;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }
}

// ─────────────────────────────────────────────
// MODAL
// ─────────────────────────────────────────────
function openModal() {
  if (!state.editingTaskId) {
    document.getElementById('modalTitle').textContent = 'Add Task';
    document.getElementById('taskTitleInput').value = '';
    document.getElementById('taskCategory').value = 'Health';
    document.getElementById('taskPriority').value = 'medium';
    document.getElementById('taskTime').value = '';
    document.getElementById('taskRecurring').checked = false;
  }
  document.getElementById('taskModal').classList.add('show');
  setTimeout(() => document.getElementById('taskTitleInput').focus(), 200);
}

function closeModal() {
  document.getElementById('taskModal').classList.remove('show');
  state.editingTaskId = null;
}

// Close modal on backdrop click
document.getElementById('taskModal').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

// Enter key in modal
document.getElementById('taskTitleInput').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') saveTask();
});

// ─────────────────────────────────────────────
// SETTINGS
// ─────────────────────────────────────────────
function openSettings() {
  document.getElementById('scriptUrl').value = settings.scriptUrl || '';
  document.getElementById('userEmail').value = settings.userEmail || '';
  renderRecurringList();
  document.getElementById('settingsOverlay').classList.add('show');
}

function closeSettings() {
  document.getElementById('settingsOverlay').classList.remove('show');
}

function closeSettingsOutside(e) {
  if (e.target === document.getElementById('settingsOverlay')) closeSettings();
}

function saveSettings() {
  settings.scriptUrl = document.getElementById('scriptUrl').value.trim();
  settings.userEmail = document.getElementById('userEmail').value.trim();
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  closeSettings();
  updateSetupBanner();
  showToast('Settings saved!');
}

function renderRecurringList() {
  const list = document.getElementById('recurringList');
  list.innerHTML = settings.recurringTasks.map((rt, i) => `
    <div class="recurring-item">
      <span style="flex:1">${rt.title} <span style="color:var(--text-tertiary);font-size:0.75rem;">(${rt.category}, ${rt.timeEst || '?'}m)</span></span>
      <button class="task-action-btn delete" onclick="removeRecurring(${i})" title="Remove">✕</button>
    </div>
  `).join('');
}

function removeRecurring(index) {
  settings.recurringTasks.splice(index, 1);
  saveSettings();
  renderRecurringList();
}

function updateSetupBanner() {
  const banner = document.getElementById('setupBanner');
  if (settings.scriptUrl && settings.userEmail) {
    banner.classList.add('hidden');
  } else {
    banner.classList.remove('hidden');
  }
}

// ─────────────────────────────────────────────
// FILTER
// ─────────────────────────────────────────────
function setFilter(btn, filter) {
  currentFilter = filter;
  document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderTasks();
}

// ─────────────────────────────────────────────
// DATA UTILS
// ─────────────────────────────────────────────
function clearAllData() {
  if (!confirm('Delete ALL data? This cannot be undone.')) return;
  localStorage.removeItem(STATE_KEY);
  localStorage.removeItem(HISTORY_KEY);
  state = { tasks: [], currentStreak: 0, longestStreak: 0, lastCompletedDate: null, lastCheckedDate: null };
  history = [];
  renderAll();
  closeSettings();
  showToast('All data cleared.');
}

function exportData() {
  const data = { state, history, settings, exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `focus-export-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
function showToast(msg) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  t.style.cssText = `
    position:fixed;bottom:30px;left:50%;transform:translateX(-50%);
    background:var(--text-primary);color:white;padding:10px 22px;
    border-radius:20px;font-size:0.85rem;font-weight:500;z-index:500;
    box-shadow:var(--shadow-md);animation:toastIn 0.3s ease both;
    font-family:var(--font-body);
  `;
  document.head.insertAdjacentHTML('beforeend', `<style>@keyframes toastIn{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}</style>`);
  document.body.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = '0.3s'; setTimeout(() => t.remove(), 300); }, 2500);
}

// ─────────────────────────────────────────────
// HEADER DATE
// ─────────────────────────────────────────────
function setHeaderDate() {
  const d = new Date();
  document.getElementById('headerDate').textContent = d.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric'
  });
}

// ─────────────────────────────────────────────
// QUOTE OF THE DAY (deterministic by date)
// ─────────────────────────────────────────────
function setDailyQuote() {
  const d = new Date();
  const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  const idx = seed % QUOTES.length;
  const q = QUOTES[idx];
  document.getElementById('quoteText').textContent = q.text;
  document.getElementById('quoteAuthor').textContent = `— ${q.author}`;
}

// ─────────────────────────────────────────────
// WEEKLY EMAIL SCHEDULE CHECK
// ─────────────────────────────────────────────
function checkWeeklyReport() {
  const d = new Date();
  if (d.getDay() === 0) { // Sunday
    const lastReport = localStorage.getItem('focus_last_weekly_report');
    const thisWeek = `${d.getFullYear()}-W${getWeekNumber(d)}`;
    if (lastReport !== thisWeek && settings.scriptUrl) {
      sendWeeklyReport();
      localStorage.setItem('focus_last_weekly_report', thisWeek);
    }
  }
}

function getWeekNumber(d) {
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// ─────────────────────────────────────────────
// MIDNIGHT RESET CHECK
// ─────────────────────────────────────────────
function startMidnightCheck() {
  // Check every minute
  setInterval(() => {
    handleDayRollover();
    checkDeadline();
    checkWeeklyReport();
  }, 60_000);
}

// ─────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────
function init() {
  loadState();
  loadHistory();
  loadSettings();
  handleDayRollover();

  setHeaderDate();
  setDailyQuote();
  renderAll();
  startCountdown();
  startMidnightCheck();

  // If first launch and no tasks, auto-load defaults
  if (getTodayTasks().length === 0) {
    // Show empty state with invite to load defaults
  }
}

// Start app
init();
