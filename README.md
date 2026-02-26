# Real-Time Analytics Dashboard

A full-stack web application that simulates a live data pipeline: it generates streaming events, processes them into rolling aggregates, and displays interactive visualizations that update in near real time. Think of it like a mini Datadog or Grafana you can run locally.

---

## What Does It Do?

### The Server (Backend)

The Node.js server does three things simultaneously:

1. **Generates fake events** every 100ms — simulating traffic from a real web application (page views, API calls, purchases, errors, logins, etc.). Each event has realistic fields like `userId`, `region`, `endpoint`, `latency`, `status`, and `device`.

2. **Processes events in real time** — deduplicates by event ID, validates the schema, and feeds events into an aggregation engine that maintains rolling statistics across multiple time windows (1 min, 5 min, 15 min, 1 hr, 24 hr):
   - Events per second (throughput)
   - Error rate
   - P50 / P95 / P99 latency percentiles
   - Top endpoints, regions, and status breakdown
   - Alert detection (fires when error rate or latency exceeds thresholds)

3. **Broadcasts results** over WebSocket every 250ms to all connected dashboard clients as batched updates.

### The Client (Frontend)

The React dashboard connects to the server over WebSocket and renders:

- **8 metric cards** — events/sec, total events, error rate, p50/p95/p99/avg latency, total ingested
- **Throughput chart** — a live area chart showing events per second over the last 60 seconds
- **Top Endpoints** — horizontal bar chart ranking the most-hit API endpoints
- **Top Regions** — horizontal bar chart showing traffic by geographic region
- **Status Breakdown** — donut chart showing success vs error vs timeout vs pending
- **Recent Events table** — virtualized list of the last 200 events, sortable by any column, with color-coded type and status badges. Click any row to open a detail drawer.
- **Alert panel** — shows fired alerts with values, thresholds, and an Acknowledge button
- **Alert banner** — red toast at the top when there are unacknowledged alerts

### Interactive Features

- **Filter by** time window (1m / 5m / 15m / 1h / 24h), status, region, event type, or free-text search
- **Click chart segments** to drill down (e.g. click "error" on the donut to filter the table to errors only)
- **Shareable URLs** — filter state is encoded in query params (`?status=error&region=us-east`)
- **Saved views** — save and load named filter presets (stored in localStorage)
- **Pause / Resume** live updates without disconnecting
- **Export CSV** of the currently filtered events
- **Export JSON** of the current metrics snapshot
- **Auto-reconnect** with exponential backoff if the WebSocket connection drops

---

## How to Run It

### Prerequisites

- **Node.js 18+** installed ([download here](https://nodejs.org/))
- A terminal (PowerShell, Command Prompt, Git Bash, etc.)

### Step 1: Install dependencies

Open a terminal in the project root folder and run:

```bash
cd server
npm install
cd ../client
npm install
cd ..
```

### Step 2: Start the server

In one terminal:

```bash
cd server
npm start
```

You should see:

```
Server listening on http://localhost:3001
WebSocket: ws://localhost:3001/ws
Generating events every 100ms, broadcasting every 250ms
```

### Step 3: Start the client

In a **second** terminal:

```bash
cd client
npm run dev
```

You should see:

```
VITE ready in ~1s
➜  Local: http://localhost:5173/
```

### Step 4: Open the dashboard

Go to **http://localhost:5173** in your browser. The dashboard will connect to the server and start showing live data immediately.

---

## Running with Docker (Alternative)

If you have Docker installed, you can run everything in one command:

```bash
docker compose up --build
```

Then open **http://localhost:3001** in your browser.

---

## Running Tests

```bash
cd server
npm test
```

Runs 11 unit tests covering:
- Ring buffer storage and wraparound
- Percentile computation
- Error rate calculation
- Throughput timeline bucketing
- Alert triggering and acknowledgement
- Top-N ranking

---

## Running the Load Test

To stress-test the server with high event volume:

```bash
cd server
npm run loadtest
```

Defaults to 100 events/sec for 30 seconds. You can customize:

```bash
node src/loadtest.js ws://localhost:3001/ws 500 60
#                    URL                    rate duration(s)
```

---

## Project Structure

```
Real_Time_Analytics_Dashboard/
├── server/                        # Node.js backend
│   ├── package.json
│   └── src/
│       ├── index.js               # Express + WebSocket server, broadcast loop
│       ├── eventGenerator.js      # Simulates realistic web traffic events
│       ├── schema.js              # Event validation and constants
│       ├── aggregator.js          # Rolling window aggregates, ring buffer, alerts
│       ├── loadtest.js            # Configurable WebSocket load test
│       └── __tests__/
│           └── aggregator.test.js # Unit tests for core logic
├── client/                        # React frontend
│   ├── package.json
│   ├── vite.config.js             # Vite config with dev proxy
│   ├── index.html
│   └── src/
│       ├── main.jsx               # Entry point
│       ├── App.jsx                # Root component, wires hooks to UI
│       ├── App.css                # Full dark-theme stylesheet
│       ├── lib/
│       │   └── constants.js       # Colors, labels, window sizes
│       ├── hooks/
│       │   ├── useWebSocket.js    # WebSocket connection + reconnect logic
│       │   └── useDashboard.js    # Filters, URL sync, export, saved views
│       └── components/
│           ├── Dashboard.jsx      # Main dashboard layout
│           ├── MetricCards.jsx     # KPI cards grid
│           ├── ThroughputChart.jsx # Live area chart (Recharts)
│           ├── TopCategories.jsx   # Horizontal bar chart (Recharts)
│           ├── StatusBreakdown.jsx # Donut chart (Recharts)
│           ├── EventsTable.jsx    # Virtualized sortable table
│           ├── EventDetail.jsx    # Slide-in event detail drawer
│           ├── Filters.jsx        # Sidebar filters + saved views
│           ├── AlertPanel.jsx     # Alert list with acknowledge
│           ├── ExportButtons.jsx  # CSV and JSON export
│           └── ConnectionStatus.jsx # Live/disconnected indicator
├── Dockerfile                     # Multi-stage production build
├── docker-compose.yml             # One-command local deployment
├── .gitignore
└── README.md
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Server port |
| `API_TOKEN` | `dev-token-123` | Bearer token for the REST `/api/events` endpoint |
| `EVENT_INTERVAL_MS` | `100` | Milliseconds between generated events (~10/sec) |
| `BROADCAST_INTERVAL_MS` | `250` | Milliseconds between WebSocket broadcasts to clients |

---

## REST API

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | None | Server health + uptime + connection count |
| `GET` | `/api/metrics` | None | Current aggregation snapshot (JSON) |
| `POST` | `/api/events` | Bearer token | Ingest a custom event |
| `POST` | `/api/alerts/:id/acknowledge` | None | Acknowledge an alert |

---

## Tech Stack

- **Server**: Node.js, Express, ws (WebSocket), crypto (UUID)
- **Client**: React 18, Vite, Recharts, @tanstack/react-virtual
- **Styling**: Custom CSS with CSS variables (dark theme)
- **Deployment**: Docker multi-stage build, Docker Compose

---

## Key Design Decisions

- **Ring buffers** for event storage — O(1) insert, bounded memory, no GC pressure from array resizing
- **Server-side aggregation** — the server computes all metrics and sends snapshots, so clients stay thin
- **Batched broadcasts** — events are buffered and sent every 250ms instead of per-event, reducing WebSocket overhead
- **Incremental percentiles** — latencies are sorted per-window for exact percentile computation (not approximation)
- **Virtualized table** — only visible rows are rendered, so 200+ events don't slow down the DOM
- **URL-encoded filters** — copy-paste the URL to share a specific filtered view with someone
