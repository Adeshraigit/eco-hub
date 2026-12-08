(() => {
  const CHAT_STORAGE_KEY = "ecosmart.chat.v1";
  const chatForm = document.getElementById("chatForm");
  const chatMessagesElement = document.getElementById("chatMessages");
  let chatMessages = readChatHistory();
  let currentMode = "chat";
  let isChatSending = false;
  let chatRequestVersion = 0;

  function readChatHistory() {
    try {
      const value = JSON.parse(localStorage.getItem(CHAT_STORAGE_KEY) || "[]");
      return Array.isArray(value)
        ? value.filter((item) => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string").slice(-24)
        : [];
    } catch {
      return [];
    }
  }

  function saveChatHistory() {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatMessages.slice(-24)));
    } catch {
      window.EcoHome?.showToast("This chat could not be saved in browser storage.");
    }
  }

  async function postJson(url, payload) {
    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch {
      throw new Error("Could not reach the EcoSmart server. Check that it is running and try again.");
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data?.error?.message || "The request could not be completed. Please try again.");
    return data;
  }

  function addTextElement(parent, tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    parent.append(node);
    return node;
  }

  function formatPlan(solution) {
    const sections = [];
    if (solution.analysis) sections.push(`Problem analysis\n${solution.analysis}`);

    const recommendations = Array.isArray(solution.recommendations) ? solution.recommendations.slice(0, 5) : [];
    if (recommendations.length) {
      const items = recommendations.map((recommendation, index) => {
        const cost = ["low", "medium", "high"].includes(String(recommendation?.costCategory).toLowerCase())
          ? ` (${String(recommendation.costCategory).toLowerCase()} cost)`
          : "";
        const lines = [`${index + 1}. ${recommendation?.title || "Practical next step"}${cost}`];
        for (const step of (Array.isArray(recommendation?.steps) ? recommendation.steps : []).slice(0, 5)) {
          lines.push(`   • ${String(step)}`);
        }
        if (recommendation?.estimatedCost) lines.push(`   Estimated cost: ${String(recommendation.estimatedCost)}`);
        return lines.join("\n");
      });
      sections.push(`Recommended solutions · overall cost ${String(solution.overallCost || "varies").toLowerCase()}\n${items.join("\n")}`);
    }

    const benefits = Array.isArray(solution.environmentalBenefits) ? solution.environmentalBenefits.slice(0, 5) : [];
    if (benefits.length) sections.push(`Environmental benefits\n${benefits.map((item) => `• ${String(item)}`).join("\n")}`);
    if (solution.dailyHabit) sections.push(`Daily green habit\n${String(solution.dailyHabit)}`);
    const tips = Array.isArray(solution.additionalTips) ? solution.additionalTips.slice(0, 5) : [];
    if (tips.length) sections.push(`Additional tips\n${tips.map((item) => `• ${String(item)}`).join("\n")}`);

    return sections.join("\n\n") || "The AI returned an incomplete plan. Please try again with a little more detail.";
  }

  function renderChat() {
    if (!chatMessagesElement) return;
    chatMessagesElement.replaceChildren();
    if (chatMessages.length === 0) {
      const welcome = document.createElement("div");
      welcome.className = "chat-welcome";
      addTextElement(welcome, "strong", "", "What would you like to improve at home?");
      addTextElement(welcome, "p", "", "Ask a question or build a practical plan.");
      chatMessagesElement.append(welcome);
    } else {
      for (const message of chatMessages) appendMessageTo(chatMessagesElement, message.role, message.content);
    }
    chatMessagesElement.scrollTop = chatMessagesElement.scrollHeight;
  }

  function appendMessageTo(container, role, content) {
    const message = document.createElement("div");
    message.className = `chat-message ${role}`;
    addTextElement(message, "div", "chat-bubble", content);
    container.append(message);
  }

  function appendTransientError(text) {
    if (!chatMessagesElement) return;
    const node = document.createElement("div");
    node.className = "chat-error-message";
    node.setAttribute("role", "status");
    node.textContent = text;
    chatMessagesElement.append(node);
    chatMessagesElement.scrollTop = chatMessagesElement.scrollHeight;
  }

  function setMode(mode, category) {
    currentMode = mode === "plan" ? "plan" : "chat";
    if (category) {
      const categorySelect = document.getElementById("planCategory");
      if (categorySelect && [...categorySelect.options].some((option) => option.value === category)) categorySelect.value = category;
    }
    document.querySelectorAll(".chat-mode-button[data-mode]").forEach((button) => {
      const active = button.dataset.mode === currentMode;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    document.getElementById("planCategory")?.classList.toggle("hidden", currentMode !== "plan");
    const input = document.getElementById("chatInput");
    if (input) {
      input.maxLength = currentMode === "plan" ? 1200 : 1600;
      input.placeholder = currentMode === "plan" ? "Describe a home challenge…" : "Ask about greener living…";
    }
  }

  function setChatLoading(loading) {
    const indicator = document.getElementById("typingIndicator");
    const send = chatForm?.querySelector("button[type='submit']");
    indicator?.classList.toggle("hidden", !loading);
    if (send) send.disabled = loading;
    if (chatMessagesElement && loading) chatMessagesElement.scrollTop = chatMessagesElement.scrollHeight;
  }

  async function sendChatMessage(text) {
    if (isChatSending) return;
    const cleanText = text.trim();
    if (!cleanText) return;

    const requestMode = currentMode;
    const category = document.getElementById("planCategory")?.value || "general";
    isChatSending = true;
    chatMessages.push({ role: "user", content: cleanText });
    chatMessages = chatMessages.slice(-24);
    saveChatHistory();
    renderChat();
    setChatLoading(true);
    const requestVersion = chatRequestVersion;

    try {
      let answer;
      if (requestMode === "plan") {
        const result = await postJson("/api/ai/solution", { problem: cleanText, category });
        if (!result.solution || typeof result.solution !== "object") throw new Error("The AI response was incomplete. Please try again.");
        answer = formatPlan(result.solution);
      } else {
        const context = chatMessages.slice(-8).map((message) => ({
          role: message.role,
          content: message.content.slice(0, message.role === "user" ? 1600 : 3000)
        }));
        const result = await postJson("/api/ai/chat", { messages: context });
        if (typeof result.answer !== "string" || !result.answer.trim()) throw new Error("The AI returned an empty answer. Please try again.");
        answer = result.answer.trim();
      }

      if (requestVersion !== chatRequestVersion) return;
      if (requestMode === "plan") window.EcoHome?.incrementSolutions();
      chatMessages.push({ role: "assistant", content: answer });
      chatMessages = chatMessages.slice(-24);
      saveChatHistory();
      renderChat();
      if (requestMode === "plan") {
        window.EcoHome?.showToast("Your plan is ready.");
        setMode("chat");
      }
    } catch (error) {
      if (chatRequestVersion === requestVersion) appendTransientError(error.message);
    } finally {
      if (chatRequestVersion === requestVersion) {
        setChatLoading(false);
        isChatSending = false;
      }
    }
  }

  function handleChatSubmit(event) {
    event.preventDefault();
    const input = document.getElementById("chatInput");
    const message = input?.value || "";
    if (!message.trim()) return;
    if (currentMode === "plan" && message.trim().length < 8) {
      appendTransientError("Describe the home challenge in at least 8 characters.");
      input?.focus();
      return;
    }
    if (currentMode === "plan" && message.trim().length > 1200) {
      appendTransientError("Keep plan descriptions to 1,200 characters or fewer.");
      input?.focus();
      return;
    }
    input.value = "";
    void sendChatMessage(message);
  }

  function clearChat() {
    chatRequestVersion += 1;
    isChatSending = false;
    setChatLoading(false);
    chatMessages = [];
    saveChatHistory();
    renderChat();
    window.EcoHome?.showToast("Conversation cleared.");
  }

  function init() {
    chatForm?.addEventListener("submit", handleChatSubmit);
    document.getElementById("clearChat")?.addEventListener("click", clearChat);
    document.querySelectorAll(".chat-mode-button[data-mode]").forEach((button) => {
      button.addEventListener("click", () => setMode(button.dataset.mode));
    });
    document.querySelectorAll("[data-chat-prompt]").forEach((button) => {
      button.addEventListener("click", () => {
        setMode(button.dataset.chatMode || "chat", button.dataset.chatCategory);
        const input = document.getElementById("chatInput");
        if (input) input.value = button.dataset.chatPrompt || "";
        chatForm?.requestSubmit();
        document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
    setMode("chat");
    renderChat();
  }

  window.EcoAI = { setMode };
  document.addEventListener("DOMContentLoaded", init);
})();
