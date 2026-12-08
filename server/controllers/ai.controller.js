import { createChatReply, createSolution } from "../services/groq.service.js";

const CATEGORIES = new Set(["energy", "water", "waste", "home", "indoor", "general"]);
const sendAiError = (response, error) => {
  if (error?.code === "MISSING_GROQ_API_KEY") {
    return response.status(503).json({
      error: {
        code: "AI_NOT_CONFIGURED",
        message: "EcoSmart AI is not configured yet. Add your GROQ_API_KEY to the local .env file, then restart the server."
      }
    });
  }
  console.error("Groq request failed:", error?.message || "Unknown provider error");
  return response.status(502).json({
    error: {
      code: "AI_PROVIDER_ERROR",
      message: "The AI service could not complete that request. Please try again in a moment."
    }
  });
};

export async function generateSolution(request, response) {
  const problem = typeof request.body?.problem === "string" ? request.body.problem.trim() : "";
  const category = typeof request.body?.category === "string" ? request.body.category : "general";

  if (problem.length < 8 || problem.length > 1200) {
    return response.status(400).json({ error: { code: "INVALID_PROBLEM", message: "Describe the household challenge in 8 to 1,200 characters." } });
  }
  if (!CATEGORIES.has(category)) {
    return response.status(400).json({ error: { code: "INVALID_CATEGORY", message: "Choose one of the available sustainability categories." } });
  }

  try {
    const solution = await createSolution({ problem, category });
    return response.json({ solution });
  } catch (error) {
    return sendAiError(response, error);
  }
}

export async function chat(request, response) {
  const messages = request.body?.messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 8) {
    return response.status(400).json({ error: { code: "INVALID_HISTORY", message: "Send between 1 and 8 recent chat messages." } });
  }

  const cleanMessages = [];
  for (const item of messages) {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") {
      return response.status(400).json({ error: { code: "INVALID_MESSAGE", message: "Each chat message must have a user or assistant role and text content." } });
    }
    const content = item.content.trim();
    const messageLimit = item.role === "user" ? 1600 : 3000;
    if (!content || content.length > messageLimit) {
      return response.status(400).json({ error: { code: "INVALID_MESSAGE_LENGTH", message: `Each ${item.role} message must contain 1 to ${messageLimit.toLocaleString("en-IN")} characters.` } });
    }
    cleanMessages.push({ role: item.role, content });
  }
  if (cleanMessages.at(-1)?.role !== "user") {
    return response.status(400).json({ error: { code: "INVALID_LAST_MESSAGE", message: "The last chat message must be from you." } });
  }

  try {
    const answer = await createChatReply(cleanMessages);
    return response.json({ answer });
  } catch (error) {
    return sendAiError(response, error);
  }
}
