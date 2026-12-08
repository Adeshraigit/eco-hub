(() => {
  const STATS_KEY = "ecosmart.stats.v1";
  const CATEGORIES = {
    energy: {
      kicker: "ENERGY SAVING",
      title: "Make your home's energy go further.",
      description: "A few thoughtful changes can make everyday energy use easier to understand. Start with the simple things, then decide whether a bigger upgrade fits your home.",
      points: ["Switch off lights and devices when they are not needed.", "Use daylight and ventilation when the weather is comfortable.", "Check appliance labels before buying a replacement.", "Ask a qualified installer before adding solar or changing wiring."]
    },
    water: {
      kicker: "WATER CONSERVATION",
      title: "Make every drop count.",
      description: "Look for routines that use water more carefully, and pay attention to leaks or fixtures that need professional attention.",
      points: ["Turn off the tap while brushing or soaping dishes.", "Use a bucket or watering can where it suits the task.", "Explore rainwater harvesting where climate, building rules, and a qualified installation support it.", "Check for visible drips and arrange repairs when needed."]
    },
    waste: {
      kicker: "WASTE MANAGEMENT",
      title: "Make less waste feel more manageable.",
      description: "Start with the materials your household uses most. Reuse what is practical, and follow the sorting guidance from your local collection service.",
      points: ["Keep reusable bags and containers where you can reach them.", "Separate materials using your local recycling rules.", "Plan meals and store food to reduce avoidable spoilage.", "Compost suitable food scraps if your home and local rules allow it."]
    },
    home: {
      kicker: "SUSTAINABLE HOME",
      title: "Create a home that feels good to live in.",
      description: "Comfort and sustainability can start with simple, low-disruption changes that fit your climate, building, and daily life.",
      points: ["Use curtains or blinds to manage direct sun and heat.", "Open windows for natural ventilation when outdoor air is comfortable.", "Choose durable, repairable items when replacing household goods.", "Ask a qualified professional before structural or electrical work."]
    },
    indoor: {
      kicker: "INDOOR ENVIRONMENT",
      title: "Make indoor comfort a little more thoughtful.",
      description: "Air, daylight, shade, and moisture all shape how a home feels. Choose changes that fit your local climate and any health needs in your household.",
      points: ["Ventilate rooms when outdoor air quality and weather allow.", "Keep damp areas dry and address persistent moisture promptly.", "Use shading to reduce direct heat gain in sunny rooms.", "Consult a professional for persistent air-quality or mold concerns."]
    },
    general: {
      kicker: "GREEN LIVING",
      title: "A greener home starts with one useful step.",
      description: "Choose a change that is easy to repeat. Small household routines can make sustainable choices feel less complicated.",
      points: ["Pick one household routine to improve this week.", "Start with low-cost actions before planning major upgrades.", "Involve everyone at home in choosing what feels realistic.", "Review your progress and adjust when your routine changes."]
    }
  };

  let toastTimer;
  function getStats() {
    try {
      const stats = JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
      return { solutionsGenerated: Math.max(0, Number(stats.solutionsGenerated) || 0) };
    } catch {
      return { solutionsGenerated: 0 };
    }
  }

  function saveStats(stats) {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch { /* App remains usable without storage. */ }
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    const text = document.getElementById("toastMessage");
    if (!toast || !text) return;
    text.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3000);
  }

  function incrementSolutions() {
    const stats = getStats();
    stats.solutionsGenerated += 1;
    saveStats(stats);
    window.EcoDashboard?.render();
  }

  window.EcoHome = { showToast, incrementSolutions, getSolutionCount: () => getStats().solutionsGenerated };

  function updateIcon(button, name) {
    button.replaceChildren();
    const icon = document.createElement("i");
    icon.dataset.lucide = name;
    icon.setAttribute("aria-hidden", "true");
    button.append(icon);
    if (window.lucide) window.lucide.createIcons();
  }

  function setupMobileNavigation() {
    const toggle = document.getElementById("menuToggle");
    const nav = document.getElementById("mainNav");
    if (!toggle || !nav) return;
    const close = () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation menu");
      updateIcon(toggle, "menu");
    };
    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
      updateIcon(toggle, isOpen ? "x" : "menu");
    });
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
    document.addEventListener("click", (event) => {
      const path = event.composedPath();
      if (nav.classList.contains("open") && !path.includes(nav) && !path.includes(toggle)) close();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("open")) close();
    });
  }

  function openCategory(category) {
    const data = CATEGORIES[category] || CATEGORIES.general;
    const dialog = document.getElementById("categoryDialog");
    if (!dialog) return;
    document.getElementById("dialogKicker").textContent = data.kicker;
    document.getElementById("dialogTitle").textContent = data.title;
    document.getElementById("dialogDescription").textContent = data.description;
    const list = document.getElementById("dialogList");
    list.replaceChildren();
    for (const point of data.points) {
      const item = document.createElement("li");
      const text = document.createElement("span");
      text.textContent = point;
      item.append(text);
      list.append(item);
    }
    const action = document.getElementById("dialogAction");
    action.dataset.planCategory = category;
    if (typeof dialog.showModal === "function") dialog.showModal();
  }

  function setupCategoryDialog() {
    document.querySelectorAll("[data-open-category]").forEach((trigger) => {
      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        openCategory(trigger.dataset.openCategory);
      });
    });
    const dialog = document.getElementById("categoryDialog");
    document.getElementById("closeCategoryDialog")?.addEventListener("click", () => dialog?.close());
    dialog?.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    document.getElementById("dialogAction")?.addEventListener("click", (event) => {
      event.preventDefault();
      const selectedCategory = event.currentTarget.dataset.planCategory || "general";
      window.EcoAI?.setMode("plan", selectedCategory);
      dialog?.close();
      document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.setTimeout(() => document.getElementById("chatInput")?.focus({ preventScroll: true }), 350);
    });
  }

  function setupNavHighlight() {
    if (!("IntersectionObserver" in window)) return;
    const links = [...document.querySelectorAll(".nav-links a")];
    const sections = links.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      for (const link of links) {
        const active = link.getAttribute("href") === `#${visible.target.id}`;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
    }, { rootMargin: "-28% 0px -60% 0px", threshold: [0, .15, .4] });
    sections.forEach((section) => observer.observe(section));
  }

  function init() {
    if (window.lucide) window.lucide.createIcons({ attrs: { "stroke-width": 1.8 } });
    setupMobileNavigation();
    setupCategoryDialog();
    setupNavHighlight();
    const year = document.getElementById("currentYear");
    if (year) year.textContent = new Date().getFullYear();
    window.EcoDashboard?.render();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
