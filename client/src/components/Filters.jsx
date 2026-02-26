import React, { useState } from 'react';
import { WINDOWS } from '../lib/constants';

const STATUSES = ['all', 'success', 'error', 'timeout', 'pending'];
const REGIONS = ['all', 'us-east', 'us-west', 'eu-west', 'eu-central', 'ap-south', 'ap-east'];
const TYPES = ['all', 'pageview', 'click', 'purchase', 'error', 'api_call', 'login', 'signup'];

export default function Filters({
  filters,
  onUpdate,
  onReset,
  savedViews,
  onSaveView,
  onLoadView,
  onDeleteView,
}) {
  const [viewName, setViewName] = useState('');

  const handleSave = () => {
    if (!viewName.trim()) return;
    onSaveView(viewName.trim());
    setViewName('');
  };

  return (
    <div className="filters-panel">
      <div className="filters-header">
        <h3>Filters</h3>
        <button className="btn btn-sm btn-ghost" onClick={onReset}>Reset</button>
      </div>

      <div className="filter-group">
        <label>Time Window</label>
        <div className="btn-group">
          {WINDOWS.map(w => (
            <button
              key={w}
              className={`btn btn-sm ${filters.window === w ? 'btn-active' : ''}`}
              onClick={() => onUpdate('window', w)}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <label>Status</label>
        <select
          value={filters.status}
          onChange={e => onUpdate('status', e.target.value)}
          className="filter-select"
        >
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="filter-group">
        <label>Region</label>
        <select
          value={filters.region}
          onChange={e => onUpdate('region', e.target.value)}
          className="filter-select"
        >
          {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>

      <div className="filter-group">
        <label>Event Type</label>
        <select
          value={filters.type}
          onChange={e => onUpdate('type', e.target.value)}
          className="filter-select"
        >
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="filter-group">
        <label>Search</label>
        <input
          type="text"
          value={filters.search}
          onChange={e => onUpdate('search', e.target.value)}
          placeholder="endpoint, userId..."
          className="filter-input"
        />
      </div>

      <div className="filter-group views-section">
        <label>Saved Views</label>
        <div className="save-view-row">
          <input
            type="text"
            value={viewName}
            onChange={e => setViewName(e.target.value)}
            placeholder="View name"
            className="filter-input"
            onKeyDown={e => e.key === 'Enter' && handleSave()}
          />
          <button className="btn btn-sm btn-primary" onClick={handleSave}>Save</button>
        </div>
        {savedViews.length > 0 && (
          <ul className="saved-views-list">
            {savedViews.map((v, i) => (
              <li key={i} className="saved-view-item">
                <button className="btn btn-sm btn-ghost" onClick={() => onLoadView(v)}>
                  {v.name}
                </button>
                <button className="btn btn-sm btn-danger" onClick={() => onDeleteView(i)}>×</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
