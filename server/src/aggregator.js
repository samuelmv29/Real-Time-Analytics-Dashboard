export class RingBuffer {
  constructor(capacity) {
    this.capacity = capacity;
    this.buffer = new Array(capacity);
    this.head = 0;
    this.size = 0;
  }

  push(item) {
    this.buffer[this.head] = item;
    this.head = (this.head + 1) % this.capacity;
    if (this.size < this.capacity) this.size++;
  }

  toArray() {
    if (this.size === 0) return [];
    if (this.size < this.capacity) return this.buffer.slice(0, this.size);
    return [...this.buffer.slice(this.head), ...this.buffer.slice(0, this.head)];
  }

  getRecent(n) {
    if (this.size === 0) return [];
    const start = this.size < this.capacity ? 0 : this.head;
    const result = [];
    const count = Math.min(n, this.size);
    for (let i = 0; i < count; i++) {
      const idx = (start + this.size - count + i) % this.capacity;
      result.push(this.buffer[idx]);
    }
    return result;
  }
}

const WINDOWS = {
  '1m':  60_000,
  '5m':  300_000,
  '15m': 900_000,
  '1h':  3_600_000,
  '24h': 86_400_000,
};

export class Aggregator {
  constructor() {
    this.events = new RingBuffer(100_000);
    this.totalIngested = 0;

    this.endpointCounts = {};
    this.regionCounts = {};
    this.statusCounts = {};
    this.deviceCounts = {};
    this.typeCounts = {};

    this.alerts = [];
    this.alertRules = [
      { id: 'high-error-rate', metric: 'errorRate', operator: '>', threshold: 0.12, window: '1m', message: 'Error rate exceeds 12%' },
      { id: 'high-p95',        metric: 'p95Latency', operator: '>', threshold: 800,  window: '1m', message: 'P95 latency exceeds 800ms' },
      { id: 'high-eps',        metric: 'eps',        operator: '>', threshold: 50,   window: '1m', message: 'Events/sec exceeds 50' },
    ];
  }

  ingest(event) {
    this.events.push(event);
    this.totalIngested++;

    if (event.endpoint) this.endpointCounts[event.endpoint] = (this.endpointCounts[event.endpoint] || 0) + 1;
    if (event.region)   this.regionCounts[event.region]     = (this.regionCounts[event.region] || 0) + 1;
    if (event.status)   this.statusCounts[event.status]     = (this.statusCounts[event.status] || 0) + 1;
    if (event.device)   this.deviceCounts[event.device]     = (this.deviceCounts[event.device] || 0) + 1;
    if (event.type)     this.typeCounts[event.type]         = (this.typeCounts[event.type] || 0) + 1;
  }

  getWindowEvents(windowMs) {
    const cutoff = Date.now() - windowMs;
    return this.events.toArray().filter(e => e.timestamp >= cutoff);
  }

  percentile(sorted, p) {
    if (sorted.length === 0) return 0;
    const i = Math.ceil(sorted.length * p / 100) - 1;
    return sorted[Math.max(0, i)];
  }

  topN(counts, n = 10) {
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([name, count]) => ({ name, count }));
  }

  buildThroughputTimeline(seconds = 60) {
    const now = Date.now();
    const buckets = new Array(seconds).fill(0);
    const cutoff = now - seconds * 1000;
    const all = this.events.toArray();

    for (let i = all.length - 1; i >= 0; i--) {
      if (all[i].timestamp < cutoff) break;
      const age = Math.floor((now - all[i].timestamp) / 1000);
      if (age >= 0 && age < seconds) buckets[seconds - 1 - age]++;
    }

    return buckets.map((count, i) => ({
      time: new Date(now - (seconds - 1 - i) * 1000).toISOString().substring(14, 19),
      count,
    }));
  }

  checkAlerts(windows) {
    const now = Date.now();
    for (const rule of this.alertRules) {
      const w = windows[rule.window];
      if (!w) continue;

      const value = rule.metric === 'errorRate' ? w.errorRate
        : rule.metric === 'p95Latency' ? w.p95Latency
        : rule.metric === 'eps' ? w.eps
        : null;
      if (value == null) continue;

      const triggered = rule.operator === '>' ? value > rule.threshold : value < rule.threshold;
      if (!triggered) continue;

      const last = this.alerts.findLast(a => a.ruleId === rule.id);
      if (last && now - last.timestamp < 30_000) continue;

      this.alerts.push({
        id: `${rule.id}-${now}`,
        ruleId: rule.id,
        message: rule.message,
        value: +value.toFixed(4),
        threshold: rule.threshold,
        window: rule.window,
        timestamp: now,
        acknowledged: false,
      });
    }

    if (this.alerts.length > 500) {
      this.alerts = this.alerts.slice(-250);
    }
  }

  acknowledgeAlert(alertId) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) alert.acknowledged = true;
    return !!alert;
  }

  getSnapshot() {
    const now = Date.now();
    const windows = {};

    for (const [key, ms] of Object.entries(WINDOWS)) {
      const events = this.getWindowEvents(ms);
      const errorCount = events.filter(e => e.status === 'error' || e.type === 'error').length;
      const latencies = events.map(e => e.latency).filter(Boolean).sort((a, b) => a - b);
      const durationSec = Math.min(ms / 1000, (now - (events[0]?.timestamp || now)) / 1000 || 1);

      windows[key] = {
        totalEvents: events.length,
        eps: +(events.length / Math.max(durationSec, 1)).toFixed(2),
        errorCount,
        errorRate: events.length > 0 ? +(errorCount / events.length).toFixed(4) : 0,
        p50Latency: this.percentile(latencies, 50),
        p95Latency: this.percentile(latencies, 95),
        p99Latency: this.percentile(latencies, 99),
        avgLatency: latencies.length > 0
          ? +(latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(1)
          : 0,
      };
    }

    this.checkAlerts(windows);

    return {
      windows,
      throughputTimeline: this.buildThroughputTimeline(60),
      topEndpoints: this.topN(this.endpointCounts),
      topRegions: this.topN(this.regionCounts),
      statusBreakdown: this.topN(this.statusCounts),
      deviceBreakdown: this.topN(this.deviceCounts),
      typeBreakdown: this.topN(this.typeCounts),
      recentEvents: this.events.getRecent(200),
      alerts: this.alerts.slice(-50),
      totalIngested: this.totalIngested,
      timestamp: now,
    };
  }
}
