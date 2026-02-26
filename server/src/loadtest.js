import WebSocket from 'ws';
import { EventGenerator } from './eventGenerator.js';

const URL = process.argv[2] || 'ws://localhost:3001/ws';
const RATE = parseInt(process.argv[3] || '100');
const DURATION_SEC = parseInt(process.argv[4] || '30');

console.log(`Load test: ${RATE} events/sec for ${DURATION_SEC}s → ${URL}`);

const generator = new EventGenerator();
let sent = 0;
let received = 0;
const start = Date.now();

const ws = new WebSocket(URL);

ws.on('open', () => {
  console.log('Connected');

  const interval = setInterval(() => {
    for (let i = 0; i < RATE / 10; i++) {
      const event = generator.generate();
      ws.send(JSON.stringify({ type: 'event', data: event }));
      sent++;
    }

    if (Date.now() - start > DURATION_SEC * 1000) {
      clearInterval(interval);
      setTimeout(() => {
        const elapsed = ((Date.now() - start) / 1000).toFixed(1);
        console.log(`\nDone: ${sent} sent, ${received} messages received in ${elapsed}s`);
        console.log(`Effective rate: ${(sent / elapsed).toFixed(0)} events/sec`);
        ws.close();
        process.exit(0);
      }, 2000);
    }
  }, 100);
});

ws.on('message', () => { received++; });
ws.on('error', (err) => { console.error('Error:', err.message); });
