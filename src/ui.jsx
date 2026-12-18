import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const P = {
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01',
  upload: 'M12 16V4m0 0L7 9m5-5 5 5M4 20h16',
  download: 'M12 4v12m0 0 5-5m-5 5-5-5M4 20h16',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  move: 'M5 12h14m0 0-5-5m5 5-5 5',
  copy: 'M8 8h11v12H8zM5 16V4h11',
  trash: 'M5 7h14M10 7V4h4v3m-8 0 1 13h10l1-13',
  close: 'M6 6l12 12M18 6 6 18',
  menu: 'M4 6h16M4 12h16M4 18h16',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  check: 'M5 12l5 5 9-10',
  alert: 'M12 4 2 20h20zM12 10v5m0 3h.01',
  rotate: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5',
  moon: 'M20 14a8 8 0 1 1-10-10 6 6 0 0 0 10 10z',
  share: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 10.5l6.8-3.9M8.6 13.5l6.8 3.9',
  chevron: 'M9 6l6 6-6 6',
  left: 'M15 6l-6 6 6 6',
  plus: 'M12 5v14M5 12h14',
  refresh: 'M20 11a8 8 0 0 0-14.5-3M4 4v4h4M4 13a8 8 0 0 0 14.5 3M20 20v-4h-4',
  more: 'M12 5v.01M12 12v.01M12 19v.01',
  camera: 'M4 7h3l1.5-2h8L18 7h2v12H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  logout: 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.6 2.77-.08-.02a1.7 1.7 0 0 0-1.74.55l-.05.07h-3.2l-.04-.07a1.7 1.7 0 0 0-1.75-.55l-.08.02-1.6-2.77.06-.06A1.7 1.7 0 0 0 10.1 15l-.08-.04v-3.2l.08-.04a1.7 1.7 0 0 0 .55-1.75l-.02-.08 1.6-1.6.08.02a1.7 1.7 0 0 0 1.75-.55l.04-.08h3.2l.05.08a1.7 1.7 0 0 0 1.74.55l.08-.02 1.6 1.6-.06.08a1.7 1.7 0 0 0-.34 1.88l.08.04v3.2z',
};

// Slightly heavier stroke and larger default size so icons stay legible for older eyes.
export const Icon = ({ name, size = 20, className }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={P[name]} />
  </svg>
);

export const formatBytes = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);
export const formatDate = (s) => {
  if (!s) return '—';
  const value = typeof s === 'string' && /^\d{4}-\d\d-\d\d \d\d/.test(s) ? `${s.replace(' ', 'T')}Z` : s;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

// ---------- toasts ----------
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setList((l) => l.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((message, kind = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setList((l) => [...l.slice(-3), { id, message, kind }]);
    timers.current.set(id, setTimeout(() => dismiss(id), kind === 'error' ? 8000 : 4500));
  }, [dismiss]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`} role={t.kind === 'error' ? 'alert' : undefined}>
            <Icon name={t.kind === 'error' ? 'alert' : 'check'} />
            <span className="toast-text">{t.message}</span>
            <button className="toast-close" onClick={() => dismiss(t.id)} aria-label="Dismiss"><Icon name="close" size={16} /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- preferences ----------
const PrefCtx = createContext(null);
export const usePrefs = () => useContext(PrefCtx);
const PALETTES = ['ocean', 'forest', 'graphite', 'berry'];
const SCALES = [1.2, 1.3, 1.4];
const systemTheme = () => {
  try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch { return 'light'; }
};
const DEFAULTS = { theme: 'light', palette: 'ocean', fontScale: 1.3, previewSize: 'm', lastOrg: null, lastFolder: null, includeSub: true };

function loadPrefs() {
  try {
    const raw = localStorage.getItem('dv_prefs');
    const saved = JSON.parse(raw || '{}');
    const palette = saved.palette === 'terracotta' ? 'graphite' : saved.palette;
    return {
      ...DEFAULTS,
      ...saved,
      // First visit follows the device setting; afterwards the saved choice wins.
      theme: saved.theme ? (saved.theme === 'dark' ? 'dark' : 'light') : (raw ? DEFAULTS.theme : systemTheme()),
      palette: PALETTES.includes(palette) ? palette : DEFAULTS.palette,
      fontScale: SCALES.includes(saved.fontScale) ? saved.fontScale : DEFAULTS.fontScale,
    };
  } catch { return DEFAULTS; }
}

export function PrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(loadPrefs);
  useEffect(() => {
    try { localStorage.setItem('dv_prefs', JSON.stringify(prefs)); } catch { /* storage unavailable */ }
    const root = document.documentElement;
    root.dataset.theme = prefs.theme === 'dark' ? 'dark' : 'light';
    root.dataset.palette = prefs.palette;
    root.style.setProperty('--font-scale', prefs.fontScale);
    root.style.colorScheme = prefs.theme === 'dark' ? 'dark' : 'light';
  }, [prefs]);
  const setPref = useCallback((patch) => setPrefs((p) => ({ ...p, ...patch })), []);
  return <PrefCtx.Provider value={{ prefs, setPref }}>{children}</PrefCtx.Provider>;
}

// ---------- shared pieces ----------
export const Spinner = ({ label = 'Loading…' }) => (
  <div className="center-note" role="status" aria-live="polite"><span className="spinner" aria-hidden="true" />{label}</div>
);
export const ErrorBox = ({ message, onRetry }) => (
  <div className="banner error" role="alert">
    <Icon name="alert" /><span>{message}</span>
    {onRetry && <button className="btn sm" onClick={onRetry}>Try again</button>}
  </div>
);
export const Empty = ({ title, children }) => <div className="empty"><strong>{title}</strong>{children && <p>{children}</p>}</div>;

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function Modal({ title, onClose, children, wide, footer }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  const titleId = useRef(`modal-${Math.random().toString(36).slice(2)}`).current;
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement;
    const dialog = dialogRef.current;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    // Move focus into the dialog (first field if any, else the dialog itself).
    const first = dialog?.querySelector('.modal-body input,.modal-body select,.modal-body textarea');
    (first || dialog)?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current?.(); return; }
      if (e.key !== 'Tab' || !dialog) return;
      const items = [...dialog.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) { e.preventDefault(); return; }
      const [head, tail] = [items[0], items[items.length - 1]];
      if (e.shiftKey && document.activeElement === head) { e.preventDefault(); tail.focus(); }
      else if (!e.shiftKey && document.activeElement === tail) { e.preventDefault(); head.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = '';
      previous?.focus?.();
    };
  }, []);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={dialogRef} className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <header>
          <h2 id={titleId}>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
}

export function useLoad(fn, deps) {
  const [state, set] = useState({ data: null, loading: true, error: null });
  const ref = useRef(0);
  const run = useCallback(() => {
    const n = ++ref.current;
    set((s) => ({ ...s, loading: true, error: null }));
    fn().then((data) => n === ref.current && set({ data, loading: false, error: null }))
      .catch((e) => n === ref.current && set({ data: null, loading: false, error: e.message }));
    // eslint-disable-next-line
  }, deps);
  useEffect(run, [run]);
  useEffect(() => () => { ref.current += 1; }, []);
  return { ...state, reload: run };
}
