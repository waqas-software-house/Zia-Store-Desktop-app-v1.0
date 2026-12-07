// src/main.tsx — Entry point: apply stored UI tokens before first render
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { applyStoredUiTokens } from './shared/stores/uiStore';
import { installGlobalModalEscape } from './shared/lib/modalStack';

// Apply theme/density/RTL before first paint to prevent flash
applyStoredUiTokens();
installGlobalModalEscape();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
