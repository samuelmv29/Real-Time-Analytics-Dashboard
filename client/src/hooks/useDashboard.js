import { useState, useMemo, useCallback, useEffect } from 'react';
import { WINDOWS } from '../lib/constants';

function getInitialFilters() {
  if (typeof window === 'undefined') return defaultFilters();
  try {
    const params = new URLSearchParams(window.location.search);
    return {
      window: params.get('window') || '1m',
      status: params.get('status') || 'all',
      region: params.get('region') || 'all',
      type: params.get('type') || 'all',
      search: params.get('search') || '',
    };
  } catch {
    return defaultFilters();
  }
}

function defaultFilters() {
  return { window: '1m', status: 'all', region: 'all', type: 'all', search: '' };
}

export function useDashboard(data) {
  const [filters, setFilters] = useState(getInitialFilters);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [savedViews, setSavedViews] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('rtad-views') || '[]');
    } catch { return []; }
  });

  // Sync filters to URL
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.window !== '1m') params.set('window', filters.window);
    if (filters.status !== 'all') params.set('status', filters.status);
    if (filters.region !== 'all') params.set('region', filters.region);
    if (filters.type !== 'all') params.set('type', filters.type);
    if (filters.search) params.set('search', filters.search);

    const qs = params.toString();
    const newUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', newUrl);
  }, [filters]);

  const updateFilter = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters());
  }, []);

  const filteredEvents = useMemo(() => {
    if (!data?.recentEvents) return [];
    return data.recentEvents.filter(e => {
      if (filters.status !== 'all' && e.status !== filters.status) return false;
      if (filters.region !== 'all' && e.region !== filters.region) return false;
      if (filters.type !== 'all' && e.type !== filters.type) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const searchable = `${e.endpoint} ${e.userId} ${e.eventId} ${e.source}`.toLowerCase();
        if (!searchable.includes(q)) return false;
      }
      return true;
    });
  }, [data?.recentEvents, filters]);

  const windowMetrics = useMemo(() => {
    if (!data?.windows) return null;
    return data.windows[filters.window] || null;
  }, [data?.windows, filters.window]);

  const saveView = useCallback((name) => {
    const views = [...savedViews, { name, filters: { ...filters }, savedAt: Date.now() }];
    setSavedViews(views);
    localStorage.setItem('rtad-views', JSON.stringify(views));
  }, [filters, savedViews]);

  const loadView = useCallback((view) => {
    setFilters(view.filters);
  }, []);

  const deleteView = useCallback((index) => {
    const views = savedViews.filter((_, i) => i !== index);
    setSavedViews(views);
    localStorage.setItem('rtad-views', JSON.stringify(views));
  }, [savedViews]);

  const exportCSV = useCallback(() => {
    if (filteredEvents.length === 0) return;
    const headers = Object.keys(filteredEvents[0]);
    const rows = filteredEvents.map(e => headers.map(h => JSON.stringify(e[h] ?? '')).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    downloadFile(csv, 'events.csv', 'text/csv');
  }, [filteredEvents]);

  const exportJSON = useCallback(() => {
    if (!data) return;
    const snapshot = {
      exportedAt: new Date().toISOString(),
      filters,
      metrics: windowMetrics,
      topEndpoints: data.topEndpoints,
      topRegions: data.topRegions,
      statusBreakdown: data.statusBreakdown,
      alerts: data.alerts,
    };
    downloadFile(JSON.stringify(snapshot, null, 2), 'metrics.json', 'application/json');
  }, [data, filters, windowMetrics]);

  return {
    filters,
    updateFilter,
    resetFilters,
    filteredEvents,
    windowMetrics,
    selectedEvent,
    setSelectedEvent,
    savedViews,
    saveView,
    loadView,
    deleteView,
    exportCSV,
    exportJSON,
  };
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
