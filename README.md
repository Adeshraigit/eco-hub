# EcoSmart Home

EcoSmart Home is a responsive sustainable-living assistant for exploring household improvements, creating AI-guided plans, tracking daily habits, and viewing transparent savings estimates.

## Features

- Reference-inspired hero with an original floating-island landscape asset
- Sustainable living categories with accessible detail dialogs
- AI chat with question and structured plan modes, powered by Groq from the Express backend
- Daily habit checklist, activity score, goal-based streak, and weekly charts
- Savings calculator with editable assumptions and INR outputs
- LocalStorage persistence for habit history, chat history, solution count, and calculator settings
- Responsive navigation, loading states, errors, and toast notifications

## Technology stack

- HTML5, Tailwind CSS CDN, custom CSS, and Vanilla JavaScript (ES modules are not used in the browser)
- Node.js and Express
- Groq JavaScript SDK (`groq-sdk`)
- Chart.js and Lucide icons via CDN
- dotenv, Helmet, and express-rate-limit

## Installation

```bash
npm install
```

## Environment setup

Copy `.env.example` to `.env` in your local project folder, then add your Groq API key to `.env`:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
PORT=3000
```

`.env` is ignored by Git. Keep it private. The key is read only by the Express server and is never sent to browser JavaScript. The model in the example is the current default; choose an available model from your Groq account if needed.

## Run the application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). AI features require a valid `GROQ_API_KEY`; without one, the app displays a setup message instead of returning a fake answer.

## Deploy to Vercel

Import the public `eco-hub` GitHub repository into Vercel. Vercel detects the Express server and serves files in `public/` from its CDN. Add `GROQ_API_KEY` in the Vercel project’s Environment Variables for AI features; never commit `.env` or copy it into the repository. Redeploy after setting the variable.

## Project architecture

```text
public/
  index.html
  css/styles.css
  js/                       # app, AI, habits, dashboard, calculator
  assets/images/            # generated hero landscape
server/
  routes/ai.routes.js
  controllers/ai.controller.js
  services/groq.service.js
server.js
```

API endpoints:

- `POST /api/ai/solution` — used by the chatbot plan mode to return structured recommendations.
- `POST /api/ai/chat` — used by the chatbot question mode to return a conversational reply.

Both endpoints apply per-IP rate limiting, enforce request-size limits, and keep Groq credentials on the server.

## Local data and estimates

Habit checks are stored by local calendar date. A day counts toward the streak after five of seven habits are checked. The green score is a habit-completion score only; it does not represent measured carbon or resource savings. Calculator outputs use the assumptions shown in the UI and should be treated as estimates, not guarantees.

## Screenshots

Add project screenshots here after capturing the running app.
