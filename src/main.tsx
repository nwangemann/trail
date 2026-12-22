import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { reached } from './state/stages.ts';
import './styles/page.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// The built page arrives with the resume already in `#root` (ADR 5): take that markup over.
// The dev server sends an empty `#root`: render into it.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
reached('shell');
