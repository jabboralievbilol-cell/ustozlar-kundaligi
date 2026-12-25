import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import AppGate from './AppGate.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <AppGate />
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </HashRouter>
  </StrictMode>,
);
