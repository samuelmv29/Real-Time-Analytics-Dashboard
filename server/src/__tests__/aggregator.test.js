import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RingBuffer, Aggregator } from '../aggregator.js';

describe('RingBuffer', () => {
  it('stores and retrieves items in order', () => {
    const buf = new RingBuffer(5);
    for (let i = 0; i < 5; i++) buf.push(i);
    assert.deepEqual(buf.toArray(), [0, 1, 2, 3, 4]);
  });

  it('wraps around when exceeding capacity', () => {
    const buf = new RingBuffer(3);
    for (let i = 0; i < 7; i++) buf.push(i);
    assert.deepEqual(buf.toArray(), [4, 5, 6]);
    assert.equal(buf.size, 3);
  });

  it('getRecent returns last N items', () => {
    const buf = new RingBuffer(10);
    for (let i = 0; i < 8; i++) buf.push(i);
    assert.deepEqual(buf.getRecent(3), [5, 6, 7]);
  });

  it('getRecent handles wraparound', () => {
    const buf = new RingBuffer(4);
    for (let i = 0; i < 10; i++) buf.push(i);
    assert.deepEqual(buf.getRecent(2), [8, 9]);
  });
});

describe('Aggregator', () => {
  function makeEvent(overrides = {}) {
    return {
      eventId: `e-${Math.random()}`,
      timestamp: Date.now(),
      source: 'web',
      type: 'api_call',
      status: 'success',
      region: 'us-east',
      device: 'desktop',
      endpoint: '/api/users',
      userId: 'user-1',
      latency: 50,
      ...overrides,
    };
  }

  it('ingests events and tracks counts', () => {
    const agg = new Aggregator();
    agg.ingest(makeEvent({ endpoint: '/api/users' }));
    agg.ingest(makeEvent({ endpoint: '/api/users' }));
    agg.ingest(makeEvent({ endpoint: '/api/orders' }));

    assert.equal(agg.totalIngested, 3);
    assert.equal(agg.endpointCounts['/api/users'], 2);
    assert.equal(agg.endpointCounts['/api/orders'], 1);
  });

  it('computes correct percentiles', () => {
    const agg = new Aggregator();
    const latencies = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const sorted = [...latencies].sort((a, b) => a - b);

    assert.equal(agg.percentile(sorted, 50), 50);
    assert.equal(agg.percentile(sorted, 95), 100);
    assert.equal(agg.percentile(sorted, 99), 100);
  });

  it('computes error rate in snapshot', () => {
    const agg = new Aggregator();
    for (let i = 0; i < 80; i++) agg.ingest(makeEvent({ status: 'success' }));
    for (let i = 0; i < 20; i++) agg.ingest(makeEvent({ status: 'error' }));

    const snap = agg.getSnapshot();
    assert.equal(snap.windows['1m'].totalEvents, 100);
    assert.equal(snap.windows['1m'].errorRate, 0.2);
  });

  it('builds throughput timeline', () => {
    const agg = new Aggregator();
    const now = Date.now();
    for (let i = 0; i < 10; i++) {
      agg.ingest(makeEvent({ timestamp: now - 500 }));
    }

    const timeline = agg.buildThroughputTimeline(5);
    assert.equal(timeline.length, 5);
    const total = timeline.reduce((sum, b) => sum + b.count, 0);
    assert.equal(total, 10);
  });

  it('triggers alerts when thresholds exceeded', () => {
    const agg = new Aggregator();
    agg.alertRules = [
      { id: 'test-err', metric: 'errorRate', operator: '>', threshold: 0.1, window: '1m', message: 'High errors' },
    ];

    for (let i = 0; i < 50; i++) agg.ingest(makeEvent({ status: 'error' }));
    agg.getSnapshot();

    assert.ok(agg.alerts.length > 0);
    assert.equal(agg.alerts[0].ruleId, 'test-err');
  });

  it('acknowledges alerts', () => {
    const agg = new Aggregator();
    agg.alerts.push({ id: 'a-1', ruleId: 'r', acknowledged: false });
    assert.ok(agg.acknowledgeAlert('a-1'));
    assert.equal(agg.alerts[0].acknowledged, true);
    assert.ok(!agg.acknowledgeAlert('nonexistent'));
  });

  it('topN returns correct ranking', () => {
    const agg = new Aggregator();
    const counts = { a: 5, b: 10, c: 3, d: 8 };
    const top = agg.topN(counts, 3);
    assert.deepEqual(top, [
      { name: 'b', count: 10 },
      { name: 'd', count: 8 },
      { name: 'a', count: 5 },
    ]);
  });
});
