import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { EventGenerator } from './eventGenerator.js';
import { validateEvent } from './schema.js';
import { Aggregator } from './aggregator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = parseInt(process.env.PORT || '3001');
const API_TOKEN = process.env.API_TOKEN || 'dev-token-123';
const EVENT_INTERVAL_MS = parseInt(process.env.EVENT_INTERVAL_MS || '100');
const BROADCAST_INTERVAL_MS = parseInt(process.env.BROADCAST_INTERVAL_MS || '250');

const app = express();
app.use(cors());
app.use(express.json());

// Serve static client build in production
const clientDist = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDist));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const generator = new EventGenerator();
const aggregator = new Aggregator();

const seenIds = new Set();
const MAX_SEEN = 100_000;

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token !== API_TOKEN) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

function dedupe(eventId) {
  if (seenIds.has(eventId)) return false;
  seenIds.add(eventId);
  if (seenIds.size > MAX_SEEN) {
    const iter = seenIds.values();
    for (let i = 0; i < MAX_SEEN / 2; i++) seenIds.delete(iter.next().value);
  }
  return true;
}

// --- REST Endpoints ---

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    connections: wss.clients.size,
    totalIngested: aggregator.totalIngested,
  });
});

app.get('/api/metrics', (_req, res) => {
  res.json(aggregator.getSnapshot());
});

app.post('/api/events', authMiddleware, (req, res) => {
  const event = req.body;
  const v = validateEvent(event);
  if (!v.valid) return res.status(400).json({ error: v.errors });
  if (!dedupe(event.eventId)) return res.status(409).json({ error: 'Duplicate event' });
  aggregator.ingest(event);
  res.status(202).json({ status: 'accepted', eventId: event.eventId });
});

app.post('/api/alerts/:alertId/acknowledge', (req, res) => {
  const ok = aggregator.acknowledgeAlert(req.params.alertId);
  if (!ok) return res.status(404).json({ error: 'Alert not found' });
  res.json({ status: 'acknowledged' });
});

// SPA fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

// --- WebSocket ---

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.send(JSON.stringify({ type: 'snapshot', data: aggregator.getSnapshot() }));

  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);
      if (msg.type === 'ping') ws.send(JSON.stringify({ type: 'pong' }));
      if (msg.type === 'acknowledge' && msg.alertId) {
        aggregator.acknowledgeAlert(msg.alertId);
      }
    } catch { /* ignore malformed */ }
  });
});

// Heartbeat — close dead connections
setInterval(() => {
  wss.clients.forEach(ws => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30_000);

// --- Event Generation Loop ---

let eventBuffer = [];

setInterval(() => {
  const event = generator.generate();
  if (dedupe(event.eventId)) {
    aggregator.ingest(event);
    eventBuffer.push(event);
  }
}, EVENT_INTERVAL_MS);

// --- Broadcast Loop (batched) ---

setInterval(() => {
  if (wss.clients.size === 0) {
    eventBuffer = [];
    return;
  }

  const payload = JSON.stringify({
    type: 'batch',
    events: eventBuffer,
    aggregates: aggregator.getSnapshot(),
  });

  wss.clients.forEach(client => {
    if (client.readyState === 1) client.send(payload);
  });

  eventBuffer = [];
}, BROADCAST_INTERVAL_MS);

// --- Start ---

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  console.log(`WebSocket: ws://localhost:${PORT}/ws`);
  console.log(`Generating events every ${EVENT_INTERVAL_MS}ms, broadcasting every ${BROADCAST_INTERVAL_MS}ms`);
});
