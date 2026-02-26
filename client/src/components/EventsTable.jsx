import React, { useRef, useState, useMemo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';

const COLUMNS = [
  { key: 'timestamp', label: 'Time', width: 90 },
  { key: 'type', label: 'Type', width: 80 },
  { key: 'status', label: 'Status', width: 70 },
  { key: 'endpoint', label: 'Endpoint', width: 140 },
  { key: 'region', label: 'Region', width: 80 },
  { key: 'latency', label: 'Latency', width: 70 },
  { key: 'userId', label: 'User', width: 90 },
];

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString();
}

export default function EventsTable({ events, onSelect }) {
  const parentRef = useRef(null);
  const [sortKey, setSortKey] = useState('timestamp');
  const [sortDir, setSortDir] = useState('desc');

  const sorted = useMemo(() => {
    const copy = [...events];
    copy.sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [events, sortKey, sortDir]);

  const virtualizer = useVirtualizer({
    count: sorted.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 20,
  });

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <div className="events-table-container">
      <div className="events-table-header-row">
        <h3 className="chart-title">Recent Events ({events.length})</h3>
      </div>
      <div className="table-header">
        {COLUMNS.map(col => (
          <div
            key={col.key}
            className={`table-cell table-head-cell ${sortKey === col.key ? 'sorted' : ''}`}
            style={{ width: col.width, minWidth: col.width }}
            onClick={() => handleSort(col.key)}
          >
            {col.label}
            {sortKey === col.key && (
              <span className="sort-arrow">{sortDir === 'asc' ? ' ↑' : ' ↓'}</span>
            )}
          </div>
        ))}
      </div>
      <div ref={parentRef} className="table-body">
        <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
          {virtualizer.getVirtualItems().map(vRow => {
            const event = sorted[vRow.index];
            return (
              <div
                key={vRow.key}
                className={`table-row ${event.status === 'error' ? 'row-error' : ''}`}
                style={{
                  position: 'absolute',
                  top: vRow.start,
                  height: vRow.size,
                  width: '100%',
                }}
                onClick={() => onSelect(event)}
              >
                <div className="table-cell" style={{ width: 90 }}>{formatTime(event.timestamp)}</div>
                <div className="table-cell" style={{ width: 80 }}>
                  <span className={`badge badge-${event.type}`}>{event.type}</span>
                </div>
                <div className="table-cell" style={{ width: 70 }}>
                  <span className={`badge badge-status-${event.status}`}>{event.status}</span>
                </div>
                <div className="table-cell cell-mono" style={{ width: 140 }}>{event.endpoint}</div>
                <div className="table-cell" style={{ width: 80 }}>{event.region}</div>
                <div className="table-cell" style={{ width: 70 }}>{event.latency}ms</div>
                <div className="table-cell cell-mono" style={{ width: 90 }}>{event.userId}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
