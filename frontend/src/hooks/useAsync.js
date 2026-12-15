import { useCallback, useEffect, useRef, useState } from 'react';
import { errMsg } from '../services/api';
import { useRealtime } from '../context/RealtimeContext';

/*
 * Screens that pass a cacheKey show the last data they loaded at once (kept on this device), then refresh it in the
 * background. This is why tabs open instantly instead of showing a spinner every time.
 * The cache is cleared on log out (clearDataCache).
 */
const PREFIX = 'evenly-cache:';
const mem = new Map();
const readCache = (key) => {
  if (!key) return null;
  if (mem.has(key)) return mem.get(key);
  try {
    const v = JSON.parse(localStorage.getItem(PREFIX + key) || 'null');
    if (v) mem.set(key, v);
    return v;
  } catch (e) { return null; }
};
const writeCache = (key, data) => {
  if (!key) return;
  mem.set(key, data);
  try { localStorage.setItem(PREFIX + key, JSON.stringify(data)); } catch (e) { /* storage full / private mode */ }
};
export function clearDataCache() {
  mem.clear();
  try {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
  } catch (e) { /* ignore */ }
}

/**
 * Load data from the API with loading / error states.
 * Re-runs when `deps` change and when the realtime version changes (live updates).
 */
export function useAsync(fn, deps = [], { live = true, cacheKey = null } = {}) {
  const rt = useRealtime();
  const version = live && rt ? rt.version : 0;
  const key = cacheKey ? `${cacheKey}:${JSON.stringify(deps)}` : null;
  const [state, setState] = useState(() => {
    const cached = readCache(key);
    return cached ? { data: cached, error: null, loading: false } : { data: null, error: null, loading: true };
  });
  const seq = useRef(0);

  const run = useCallback(
    (silent) => {
      const id = ++seq.current;
      const cached = readCache(key);
      if (cached) {
        silent = true;
        setState((s) => (s.data === cached ? s : { data: cached, error: null, loading: false }));
      }
      if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
      return fn()
        .then((data) => {
          writeCache(key, data);
          if (id === seq.current) setState({ data, error: null, loading: false });
          return data;
        })
        .catch((e) => {
          if (id === seq.current) setState((s) => ({ data: silent ? s.data : null, error: silent && s.data ? null : errMsg(e), loading: false }));
        });
    },
    deps // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => { run(false); }, [run]);
  useEffect(() => { if (version) run(true); }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    ...state,
    reload: () => run(false),
    refresh: () => run(true),
    setData: (data) => { writeCache(key, data); setState((s) => ({ ...s, data })); },
  };
}
