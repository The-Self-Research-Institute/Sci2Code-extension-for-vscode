import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/App';
import { createPlatform } from './platform/platform.factory';
import './app/app.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element #root not found');
}

// Created once, outside React: adapters own host connections (acquireVsCodeApi is single-use).
const platform = createPlatform();

createRoot(container).render(
  <StrictMode>
    <App platform={platform} />
  </StrictMode>,
);
