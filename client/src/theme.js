import { createTheme } from '@mui/material';

// Warm paper background, deep teal primary, serif headings for the writing side
const palettes = {
  light: {
    primary: { main: '#1f5c58' },
    secondary: { main: '#b5562b' },
    background: { default: '#f6f2ea', paper: '#fffdf8' },
    text: { primary: '#22201c', secondary: '#6b655b' },
    divider: '#e4ddd0',
  },
  dark: {
    primary: { main: '#7cc0b8', contrastText: '#10201e' },
    secondary: { main: '#e59a72' },
    background: { default: '#171614', paper: '#201e1b' },
    text: { primary: '#ece7dd', secondary: '#a8a195' },
    divider: '#37332d',
  },
};

export const SERIF = '"Source Serif 4", Georgia, serif';
const heading = (fontWeight) => ({ fontFamily: SERIF, fontWeight });

export const buildTheme = (mode) =>
  createTheme({
    palette: { mode, ...palettes[mode] },
    shape: { borderRadius: 8 },
    typography: {
      fontFamily: '"Inter", system-ui, sans-serif',
      h3: heading(700),
      h4: heading(700),
      h5: heading(700),
      h6: heading(600),
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiCssBaseline: {
        styleOverrides: (theme) => ({
          body: { overflowWrap: 'anywhere' },
          'a:not([class])': { color: theme.palette.primary.main },
        }),
      },
    },
  });
