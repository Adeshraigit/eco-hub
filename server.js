import "dotenv/config";
import express from "express";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import aiRoutes from "./server/routes/ai.routes.js";

const app = express();
const port = Number(process.env.PORT) || 3000;
const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);
const publicDirectory = path.join(currentDirectory, "public");

app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        fontSrc: ["'self'", "https://fonts.googleapis.com", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "https://images.unsplash.com", "data:"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com", "https://unpkg.com", "https://cdn.jsdelivr.net"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        styleSrcAttr: ["'unsafe-inline'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: []
      }
    }
  })
);
app.use(express.json({ limit: "24kb" }));
app.use("/api/ai", aiRoutes);
app.use(express.static(publicDirectory, { extensions: ["html"] }));

app.use((request, response) => {
  if (request.path.startsWith("/api/")) {
    return response.status(404).json({ error: { code: "NOT_FOUND", message: "That API route was not found." } });
  }
  return response.sendFile(path.join(publicDirectory, "index.html"));
});

app.use((error, request, response, next) => {
  if (response.headersSent) return next(error);
  if (error?.type === "entity.too.large") {
    return response.status(413).json({ error: { code: "REQUEST_TOO_LARGE", message: "That request is too large. Please shorten it and try again." } });
  }
  if (error instanceof SyntaxError && "body" in error) {
    return response.status(400).json({ error: { code: "INVALID_JSON", message: "The request body must be valid JSON." } });
  }
  console.error("Request failed:", error?.message || "Unknown server error");
  return response.status(500).json({ error: { code: "SERVER_ERROR", message: "Something went wrong on the server. Please try again." } });
});

app.listen(port, () => {
  console.log(`EcoSmart Home is running at http://localhost:${port}`);
  if (!process.env.GROQ_API_KEY) console.log("Add GROQ_API_KEY to .env to enable AI features.");
});
