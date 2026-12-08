(() => {
  let weeklyChart;
  let scoreChart;

  const getSolutionCount = () => {
    try {
      const saved = Number(JSON.parse(localStorage.getItem("ecosmart.stats.v1") || "{}").solutionsGenerated);
      return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
    } catch {
      return 0;
    }
  };

  function formatDay(dateKey) {
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(new Date(year, month - 1, day));
  }

  function renderStats() {
    const snapshot = window.EcoHabits?.getSnapshot();
    if (!snapshot) return;
    const values = {
      statScore: snapshot.score,
      statHabits: snapshot.completed,
      statStreak: snapshot.streak,
      statSolutions: getSolutionCount()
    };
    for (const [id, value] of Object.entries(values)) {
      const element = document.getElementById(id);
      if (element) element.textContent = String(value);
    }
  }

  function renderCharts() {
    const rows = window.EcoHabits?.getWeeklyHistory(7) || [];
    if (!window.Chart) return;
    const labels = rows.map((row) => formatDay(row.date));
    const dailyCounts = rows.map((row) => row.count);
    const dailyScores = rows.map((row) => row.score);
    const sharedOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { backgroundColor: "#183e23", padding: 10, displayColors: false } },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: "#68746a", font: { family: "Inter", size: 12 } } },
        y: { beginAtZero: true, border: { display: false }, grid: { color: "#edf1ed", drawTicks: false }, ticks: { color: "#68746a", precision: 0, padding: 8, font: { family: "Inter", size: 12 } } }
      }
    };
    const weeklyCanvas = document.getElementById("weeklyHabitsChart");
    const scoreCanvas = document.getElementById("greenScoreChart");
    if (!weeklyCanvas || !scoreCanvas) return;
    if (weeklyChart) weeklyChart.destroy();
    if (scoreChart) scoreChart.destroy();
    weeklyChart = new Chart(weeklyCanvas, {
      type: "bar",
      data: { labels, datasets: [{ label: "Habits completed", data: dailyCounts, backgroundColor: "rgba(103,168,108,.78)", hoverBackgroundColor: "#3c8a4d", borderRadius: 7, maxBarThickness: 27 }] },
      options: { ...sharedOptions, scales: { ...sharedOptions.scales, y: { ...sharedOptions.scales.y, max: 7, ticks: { ...sharedOptions.scales.y.ticks, stepSize: 1 } } } }
    });
    scoreChart = new Chart(scoreCanvas, {
      type: "line",
      data: { labels, datasets: [{ label: "Green score", data: dailyScores, borderColor: "#72a8bd", backgroundColor: "rgba(114,168,189,.12)", pointBackgroundColor: "#fff", pointBorderColor: "#72a8bd", pointBorderWidth: 2, pointRadius: 3, pointHoverRadius: 5, tension: .36, fill: true }] },
      options: { ...sharedOptions, scales: { ...sharedOptions.scales, y: { ...sharedOptions.scales.y, max: 100, ticks: { ...sharedOptions.scales.y.ticks, stepSize: 25, callback: (value) => `${value}` } } } }
    });
  }

  function render() {
    renderStats();
    renderCharts();
  }

  window.EcoDashboard = { render };
  document.addEventListener("DOMContentLoaded", render);
})();
