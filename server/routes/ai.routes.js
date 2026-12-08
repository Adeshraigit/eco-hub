import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { generateSolution, chat } from "../controllers/ai.controller.js";

const router = Router();
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many AI requests. Please wait a minute and try again." } }
});

router.post("/solution", aiLimiter, generateSolution);
router.post("/chat", aiLimiter, chat);

export default router;
