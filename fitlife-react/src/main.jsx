import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { FitLifeProvider } from './store.jsx';
import './index.css';
import './a11y.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <FitLifeProvider>
      <App />
    </FitLifeProvider>
  </React.StrictMode>
);