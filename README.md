# ContribAI — AI-Based Group Contribution Analyzer

A full-stack web application designed for university professors and software engineering team leads to objectively evaluate individual contributions in group software projects.

## Features

- **Project Setup Workspace**: Connect a GitHub repository URL, map student names to GitHub handles, upload or paste team chat logs (CSV/JSON) and document revision summaries, and test immediately with a one-click **Load Sample Project Data** button.
- **Individual Contribution Scorecards**: Displays each student's **Weighted Contribution Index (0–100%)**, automated role classification (`Core Architect`, `Coordinator`, `Documentation Lead`, `Surface / Boilerplate Heavy`, `At-Risk / Low Activity`), and 4 pillar breakdowns (`Code Impact`, `PR Reviews`, `Documentation`, `Communication`).
- **Dynamic Rubric Calibration**: Adjust grading weights live from the dashboard and recalculate student scores and badges immediately.
- **Interactive Visualizations**:
  - **Stacked Bar Chart** (Recharts): Compares meaningful logic commits against trivial formatting/boilerplate changes per member.
  - **Weekly Activity Heatmap**: Tracks week-by-week activity across Weeks 1–8 and flags pre-deadline **commit dumping** spikes.
  - **Peer-Interaction Network Summary**: Interactive collaboration graph and top interaction pairs combining PR code reviews and chat replies/mentions.
- **AI Insights & Editable Peer Reports**: Surfaces behavioral anomalies with an inspectable structured LLM prompt schema and generates editable per-student evaluation reports with Markdown export and print support.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React, Recharts
- **Backend**: Node.js, Express, modular scoring/anomaly/network/report services, local JSON persistence (`server/data/projects.json`)

## Running Locally

```bash
# 1. Install dependencies (already installed if built)
npm --prefix server install
npm --prefix client install

# 2. Build the React frontend (served automatically by Express)
npm run build

# 3. Start the full-stack server at http://localhost:3001
npm start
```

For hot-reloading development mode, run the Express API and Vite dev server in two terminals:

```bash
npm run dev:server
npm run dev:client
```
