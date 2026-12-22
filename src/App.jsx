import React, { useEffect, useRef, useState } from 'react';
import { api, getToken, setToken } from './api.js';
import { Icon, Modal, PrefsProvider, Spinner, ToastProvider, usePrefs, useToast } from './ui.jsx';
import Auth from './components/Auth.jsx';
import Workspace from './components/Workspace.jsx';
import Admin from './components/Admin.jsx';
import Reports from './components/Reports.jsx';
import Home from './components/Home.jsx';
//test
const PALETTES = [
  { id: 'ocean', name: 'Ocean', mix: 'Blue tones' },
  { id: 'forest', name: 'Forest', mix: 'Green tones' },
  { id: 'berry', name: 'Berry', mix: 'Rose tones' },
  { id: 'graphite', name: 'Graphite', mix: 'Slate tones' },
];
const TEXT_SIZES = [
  { value: 1.2, label: 'Comfortable' },
  { value: 1.3, label: 'Large' },
  { value: 1.4, label: 'Extra large' },
];
const PREVIEW_SIZES = [
  { id: 's', label: 'Small' },
  { id: 'm', label: 'Medium' },
  { id: 'l', label: 'Large' },
];

/* Clear, bold top-bar icons (drawn inline so they stay sharp at any size) */
const svgProps = { width: 28, height: 28, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const SunIcon = () => (
  <svg {...svgProps}>
    <circle cx="12" cy="12" r="4.5" />
    <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
  </svg>
);
const MoonIcon = () => (
  <svg {...svgProps}>
    <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />
  </svg>
);
const PaletteIcon = () => (
  <svg {...svgProps}>
    <path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z" />
    <circle cx="7.5" cy="11" r="1.2" fill="currentColor" />
    <circle cx="10.5" cy="7.2" r="1.2" fill="currentColor" />
    <circle cx="15" cy="7.8" r="1.2" fill="currentColor" />
  </svg>
);

function Shell() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(!!getToken());
  const [view, setView] = useState('home');
  const [uploadRequest, setUploadRequest] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const menuNavRef = useRef(null);
  const { prefs, setPref } = usePrefs();
  const toast = useToast();

  const signOut = () => { setOpenMenu(null); setToken(null); setUser(null); };
  const requestUpload = () => { setOpenMenu(null); setView('workspace'); setUploadRequest((n) => n + 1); };
  const toggleMenu = (name) => setOpenMenu((current) => (current === name ? null : name));

  useEffect(() => {
    if (getToken()) {
      api('/auth/me')
        .then((d) => setUser(d.user))
        .catch(() => setToken(null))
        .finally(() => setBooting(false));
    }
    const out = () => { setToken(null); setUser(null); toast('Session ended. Sign in again.', 'error'); };
    window.addEventListener('dv-unauth', out);
    return () => window.removeEventListener('dv-unauth', out);
  }, []);

  useEffect(() => {
    const closeOnOutside = (event) => {
      if (!menuNavRef.current?.contains(event.target)) setOpenMenu(null);
    };
    const closeOnEscape = (event) => { if (event.key === 'Escape') setOpenMenu(null); };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  useEffect(() => {
    const closeNativeMenus = (event) => {
      const clickedSummary = event.target.closest?.('details > summary');
      document.querySelectorAll('details[open]').forEach((menu) => {
        if (menu !== clickedSummary?.parentElement) menu.open = false;
      });
    };
    document.addEventListener('click', closeNativeMenus);
    return () => document.removeEventListener('click', closeNativeMenus);
  }, []);

  if (booting) return <Spinner label="Loading…" />;
  if (!user) return <Auth onAuth={(t, u) => { setToken(t); setUser(u); setView('home'); }} />;

  const canAdmin = user.role === 'admin' || user.canCreateOrg || user.canCreateFolders;
  const nextTheme = prefs.theme === 'dark' ? 'light' : 'dark';
  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'workspace', label: 'Workspace' },
    ...(user.role === 'admin' ? [{ id: 'reports', label: 'Reports' }] : []),
    ...(canAdmin ? [{ id: 'admin', label: 'Admin' }] : []),
  ];

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">DV</span>
          <span className="brand-name">DocuVault</span>
        </div>

        <nav className="primary-nav" aria-label="Main">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={view === item.id ? 'active' : ''}
              aria-current={view === item.id ? 'page' : undefined}
              onClick={() => setView(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {view === 'workspace' && (
          <nav className="menu-nav" aria-label="Workspace menu" ref={menuNavRef}>
            <div className="menu">
              <button
                className={`menu-trigger ${openMenu === 'file' ? 'selected' : ''}`}
                aria-haspopup="menu"
                aria-expanded={openMenu === 'file'}
                onClick={() => toggleMenu('file')}
              >
                File
                <Icon name="chevron" size={16} className="menu-chev" />
              </button>
              {openMenu === 'file' && (
                <div className="menu-popover" role="menu">
                  <button role="menuitem" onClick={requestUpload}>
                    <span className="menu-item-label"><Icon name="upload" />Upload to folder</span>
                  </button>
                  <div className="menu-sep" role="separator" />
                  <button role="menuitem" onClick={signOut}>
                    <span className="menu-item-label"><Icon name="logout" />Sign out</span>
                  </button>
                </div>
              )}
            </div>

            <button className="btn primary sm" onClick={requestUpload}>Upload</button>

            <div className="menu">
              <button
                className={`menu-trigger ${openMenu === 'view' ? 'selected' : ''}`}
                aria-haspopup="menu"
                aria-expanded={openMenu === 'view'}
                onClick={() => toggleMenu('view')}
              >
                View
                <Icon name="chevron" size={16} className="menu-chev" />
              </button>
              {openMenu === 'view' && (
                <div className="menu-popover" role="menu">
                  <button role="menuitem" onClick={() => setPref({ theme: nextTheme })}>
                    <span className="menu-item-label"><Icon name={nextTheme === 'dark' ? 'moon' : 'sun'} />{nextTheme === 'dark' ? 'Dark theme' : 'Light theme'}</span>
                  </button>
                  <div className="menu-sep" role="separator" />
                  <div className="menu-label">Previews</div>
                  {PREVIEW_SIZES.map((size) => (
                    <button
                      key={size.id}
                      role="menuitemradio"
                      aria-checked={prefs.previewSize === size.id}
                      className={prefs.previewSize === size.id ? 'check' : ''}
                      onClick={() => setPref({ previewSize: size.id })}
                    >
                      <span className="menu-item-label"><Icon name="image" />{size.label}</span>
                      {prefs.previewSize === size.id ? <Icon name="check" size={18} /> : null}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button className="menu-help" onClick={() => { setOpenMenu(null); setHelpOpen(true); }}>Help</button>
          </nav>
        )}

        <div className="topbar-right">
          <button
            className="icon-btn light"
            onClick={() => setPref({ theme: nextTheme })}
            title={`${nextTheme === 'dark' ? 'Dark' : 'Light'} theme`}
            aria-label={`Switch to ${nextTheme} theme`}
          >
            {nextTheme === 'dark' ? <MoonIcon /> : <SunIcon />}
          </button>
          <button className="icon-btn light" onClick={() => setSettingsOpen(true)} title="Appearance" aria-label="Appearance">
            <PaletteIcon />
          </button>
          <div className="who"><strong>{user.name}</strong><span>{user.role}</span></div>
          <button className="icon-btn light" onClick={signOut} title="Sign out" aria-label="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {view === 'admin' && canAdmin ? (
          <Admin me={user} />
        ) : view === 'reports' && user.role === 'admin' ? (
          <Reports />
        ) : view === 'home' ? (
          <Home
            user={user}
            onWorkspace={(orgId, folderId) => {
              if (orgId) setPref({ lastOrg: orgId, lastFolder: folderId });
              setView('workspace');
            }}
            onAdmin={() => setView('admin')}
          />
        ) : (
          <Workspace user={user} uploadRequest={uploadRequest} />
        )}
      </main>

      {helpOpen && (
        <Modal title="Help" onClose={() => setHelpOpen(false)}>
          <p>Pick a folder, then search or open an image.</p>
          <p className="hint">Upload needs permission.</p>
        </Modal>
      )}

      {settingsOpen && (
        <Modal title="Appearance" onClose={() => setSettingsOpen(false)}>
          <section className="appearance-section" aria-labelledby="theme-heading">
            <h3 id="theme-heading">Theme</h3>
            <div className="theme-options" role="group" aria-label="Theme">
              {['light', 'dark'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`btn ${prefs.theme === mode ? 'on' : ''}`}
                  aria-pressed={prefs.theme === mode}
                  onClick={() => setPref({ theme: mode })}
                >
                  <Icon name={mode === 'dark' ? 'moon' : 'sun'} />
                  {mode === 'dark' ? 'Dark' : 'Light'}
                </button>
              ))}
            </div>
          </section>

          <section className="appearance-section" aria-labelledby="palette-heading">
            <h3 id="palette-heading">Colors</h3>
            <div className="palette-options" role="group" aria-label="Colors">
              {PALETTES.map((palette) => (
                <button
                  key={palette.id}
                  className="palette-option"
                  type="button"
                  data-palette={palette.id}
                  aria-pressed={prefs.palette === palette.id}
                  onClick={() => setPref({ palette: palette.id })}
                >
                  <span className="palette-swatch" aria-hidden="true"><i /><i /><i /></span>
                  <span className="palette-text"><strong>{palette.name}</strong><small>{palette.mix}</small></span>
                </button>
              ))}
            </div>
          </section>

          <section className="appearance-section" aria-labelledby="text-size-heading">
            <h3 id="text-size-heading">Text size</h3>
            <div className="text-scale-options" role="group" aria-label="Text size">
              {TEXT_SIZES.map((size) => (
                <button
                  key={size.value}
                  className={`btn ${prefs.fontScale === size.value ? 'on' : ''}`}
                  type="button"
                  aria-pressed={prefs.fontScale === size.value}
                  onClick={() => setPref({ fontScale: size.value })}
                >
                  {size.label}
                </button>
              ))}
            </div>
          </section>
        </Modal>
      )}
    </div>
  );
}

export default function App() {
  return (
    <PrefsProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </PrefsProvider>
  );
}