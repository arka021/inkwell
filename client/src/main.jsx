import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import App from './App';
import { AuthProvider } from './context/AuthContext';

// Warm paper background, deep teal primary, serif headings for the writing side
const theme = createTheme({
  palette: {
    primary: { main: '#1f5c58' },
    secondary: { main: '#b5562b' },
    background: { default: '#f6f2ea', paper: '#fffdf8' },
    text: { primary: '#22201c', secondary: '#6b655b' },
    divider: '#e4ddd0',
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: '"Inter", system-ui, sans-serif',
    h4: { fontFamily: '"Source Serif 4", Georgia, serif', fontWeight: 700 },
    h5: { fontFamily: '"Source Serif 4", Georgia, serif', fontWeight: 700 },
    h6: { fontFamily: '"Source Serif 4", Georgia, serif', fontWeight: 600 },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </ThemeProvider>
);
