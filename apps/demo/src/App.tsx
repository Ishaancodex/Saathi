import React, { useState } from 'react';
import { AskSaathiProvider, AskSaathiPanel } from '@ask-saathi/plugin';
import { Home } from './Home.js';

const API_BASE_URL = '/ask-saathi-api';

function DevControls({ enabled, onToggle }: { enabled: boolean; onToggle: (next: boolean) => void }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const handleThemeChange = (next: 'light' | 'dark') => {
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 12,
        left: 12,
        right: 12,
        zIndex: 10,
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 12,
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <label
        style={{
          display: 'flex',
          gap: 6,
          alignItems: 'center',
          background: 'rgba(255,255,255,0.85)',
          padding: '6px 10px',
          borderRadius: 8,
        }}
      >
        <input type="checkbox" checked={enabled} onChange={(e) => onToggle(e.target.checked)} />
        Ask Saathi enabled
      </label>
      <select value={theme} onChange={(e) => handleThemeChange(e.target.value as 'light' | 'dark')}>
        <option value="light">Light theme</option>
        <option value="dark">Dark theme</option>
      </select>
    </div>
  );
}

export default function App() {
  const [enabled, setEnabled] = useState(true);

  return (
    <AskSaathiProvider apiBaseUrl={API_BASE_URL} enabled={enabled}>
      <DevControls enabled={enabled} onToggle={setEnabled} />
      <Home />
      <AskSaathiPanel />
    </AskSaathiProvider>
  );
}
