(() => {
  const STORAGE_KEY = "ecosmart.habits.v1";
  const DAILY_GOAL = 5;
  const HABITS = [
    { id: "lights", title: "Switch off unused lights and fans", note: "Give rooms a quick check when you leave." },
    { id: "bottle", title: "Use a reusable water bottle", note: "Keep one nearby for the day." },
    { id: "plastic", title: "Avoid one single-use plastic item", note: "Try a reusable bag, cup, or container." },
    { id: "tap", title: "Close taps properly", note: "Check for drips after washing up." },
    { id: "waste", title: "Separate wet and dry waste", note: "Follow your local collection rules." },
    { id: "daylight", title: "Use natural daylight", note: "Open curtains when the sun is comfortable." },
    { id: "plants", title: "Water plants thoughtfully", note: "Check soil first and water near the roots." }
  ];

  let history = readHistory();
  let todayKey = localDateKey();
  let midnightTimer;

  function localDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function readHistory() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return saved && typeof saved.history === "object" && saved.history ? saved.history : {};
    } catch {
      return {};
    }
  }

  function saveHistory() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 400);
    const cutoffKey = localDateKey(cutoff);
    history = Object.fromEntries(Object.entries(history).filter(([date]) => date >= cutoffKey));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ history }));
    } catch {
      window.EcoHome?.showToast("Browser storage is full. Clear some saved site data to keep tracking progress.");
    }
  }

  function completedFor(dateKey = todayKey) {
    const known = Array.isArray(history[dateKey]) ? history[dateKey] : [];
    return [...new Set(known.filter((id) => HABITS.some((habit) => habit.id === id)))];
  }

  function currentStreak() {
    let cursor = new Date();
    if (completedFor(localDateKey(cursor)).length < DAILY_GOAL) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    for (let day = 0; day < 400; day += 1) {
      if (completedFor(localDateKey(cursor)).length < DAILY_GOAL) break;
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function formatToday() {
    const today = new Date();
    return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(today);
  }

  function render() {
    const list = document.getElementById("habitList");
    if (!list) return;
    todayKey = localDateKey();
    const done = new Set(completedFor());
    list.replaceChildren();

    for (const habit of HABITS) {
      const row = document.createElement("div");
      row.className = `habit-row${done.has(habit.id) ? " is-complete" : ""}`;

      const checkbox = document.createElement("button");
      checkbox.className = "habit-check";
      checkbox.type = "button";
      checkbox.setAttribute("role", "checkbox");
      checkbox.setAttribute("aria-checked", String(done.has(habit.id)));
      checkbox.setAttribute("aria-label", `${done.has(habit.id) ? "Uncheck" : "Complete"}: ${habit.title}`);
      checkbox.innerHTML = '<i data-lucide="check" aria-hidden="true"></i>';
      checkbox.addEventListener("click", () => toggle(habit.id));


      const copy = document.createElement("span");
      copy.className = "habit-row-copy";
      const title = document.createElement("strong");
      title.textContent = habit.title;
      const note = document.createElement("small");
      note.textContent = habit.note;
      copy.append(title, note);
      row.append(checkbox, copy);
      list.append(row);
    }
    if (window.lucide) window.lucide.createIcons({ attrs: { "stroke-width": 1.8 } });
    updateSummary();
  }

  function updateSummary() {
    const done = completedFor();
    const score = Math.round((done.length / HABITS.length) * 100);
    const streak = currentStreak();
    const set = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = String(value);
    };
    set("habitDate", formatToday());
    set("greenScoreValue", score);
    set("habitsCompletedText", `${done.length} of ${HABITS.length} habits done`);
    set("habitPercentText", `${score}%`);
    set("streakValue", `${streak} ${streak === 1 ? "day" : "days"}`);
    const progress = document.getElementById("habitProgressBar");
    if (progress) progress.style.width = `${score}%`;
    const status = document.getElementById("scoreStatus");
    if (status) {
      status.textContent = done.length >= DAILY_GOAL ? "Daily goal reached" : `${Math.max(0, DAILY_GOAL - done.length)} to daily goal`;
      status.classList.toggle("goal-met", done.length >= DAILY_GOAL);
    }
    window.EcoDashboard?.render();
  }

  function toggle(id) {
    const next = new Set(completedFor());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    history[todayKey] = [...next];
    saveHistory();
    render();
  }

  function resetToday() {
    delete history[todayKey];
    saveHistory();
    render();
    window.EcoHome?.showToast("Today's checklist has been reset.");
  }

  function getWeeklyHistory(days = 7) {
    const result = [];
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    for (let offset = days - 1; offset >= 0; offset -= 1) {
      const date = new Date(base);
      date.setDate(base.getDate() - offset);
      const dateKey = localDateKey(date);
      const count = completedFor(dateKey).length;
      result.push({ date: dateKey, count, score: Math.round((count / HABITS.length) * 100) });
    }
    return result;
  }

  function getSnapshot() {
    const completed = completedFor().length;
    return { completed, total: HABITS.length, score: Math.round((completed / HABITS.length) * 100), streak: currentStreak(), dailyGoal: DAILY_GOAL };
  }

  function init() {
    render();
    document.getElementById("resetHabits")?.addEventListener("click", resetToday);
    scheduleDayRefresh();
  }

  function scheduleDayRefresh() {
    window.clearTimeout(midnightTimer);
    const now = new Date();
    const nextMidnight = new Date(now);
    nextMidnight.setHours(24, 0, 0, 100);
    midnightTimer = window.setTimeout(() => {
      const newDate = localDateKey();
      if (newDate !== todayKey) {
        todayKey = newDate;
        render();
      }
      scheduleDayRefresh();
    }, Math.max(1000, nextMidnight.getTime() - now.getTime()));
  }

  window.EcoHabits = { init, render, getSnapshot, getWeeklyHistory, habits: HABITS };
  document.addEventListener("DOMContentLoaded", init);
})();
