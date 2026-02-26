import React from 'react';

const STATUS_MAP = {
  connected: { label: 'Live', className: 'status-live' },
  connecting: { label: 'Connecting...', className: 'status-connecting' },
  disconnected: { label: 'Disconnected', className: 'status-disconnected' },
};

export default function ConnectionStatus({ status, paused, onTogglePause }) {
  const { label, className } = STATUS_MAP[status] || STATUS_MAP.disconnected;

  return (
    <div className="connection-status">
      <span className={`status-dot ${className}`} />
      <span className="status-label">{label}</span>
      <button className="btn btn-sm" onClick={onTogglePause} title={paused ? 'Resume' : 'Pause'}>
        {paused ? '▶ Resume' : '⏸ Pause'}
      </button>
    </div>
  );
}
