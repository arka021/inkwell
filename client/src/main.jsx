import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { ColorModeProvider } from './context/ColorModeContext';
import { NotifyProvider } from './context/NotifyContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <ColorModeProvider>
    <ErrorBoundary>
      <BrowserRouter>
        <NotifyProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </NotifyProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </ColorModeProvider>
);
