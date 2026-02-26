import { randomUUID } from 'crypto';

const SOURCES = ['web', 'mobile', 'api', 'iot'];
const TYPES = ['pageview', 'click', 'purchase', 'error', 'api_call', 'login', 'signup'];
const REGIONS = ['us-east', 'us-west', 'eu-west', 'eu-central', 'ap-south', 'ap-east'];
const DEVICES = ['desktop', 'mobile', 'tablet'];
const STATUSES = ['success', 'error', 'timeout', 'pending'];
const ENDPOINTS = [
  '/api/users', '/api/products', '/api/orders', '/api/auth/login',
  '/api/search', '/api/payments', '/api/notifications', '/api/analytics',
  '/api/cart', '/api/reviews', '/api/inventory', '/health',
];
const USER_POOL_SIZE = 200;

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Log-normal distribution for realistic latency
function logNormalLatency(median = 80, sigma = 0.8) {
  const u1 = Math.random();
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(1, Math.round(median * Math.exp(sigma * z)));
}

function weightedPick(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export class EventGenerator {
  constructor() {
    this.counter = 0;
  }

  generate() {
    this.counter++;
    const type = weightedPick(TYPES, [30, 25, 5, 8, 25, 5, 2]);
    const status = type === 'error'
      ? 'error'
      : weightedPick(STATUSES, [85, 5, 5, 5]);

    return {
      eventId: randomUUID(),
      timestamp: Date.now(),
      source: pick(SOURCES),
      type,
      status,
      region: pick(REGIONS),
      device: pick(DEVICES),
      endpoint: pick(ENDPOINTS),
      userId: `user-${Math.floor(Math.random() * USER_POOL_SIZE)}`,
      latency: logNormalLatency(status === 'error' ? 300 : 80),
      duration: Math.round(Math.random() * 2000),
      bytes: Math.round(Math.random() * 50000),
      value: +(Math.random() * 100).toFixed(2),
      schemaVersion: 1,
    };
  }

  generateBatch(count) {
    return Array.from({ length: count }, () => this.generate());
  }
}
