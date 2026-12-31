import { createContext, useCallback, useContext, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';

const NotifyContext = createContext(() => {});

// notify('Saved') or notify('It failed', 'error') shows a short message at the bottom
export function NotifyProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState({ message: '', severity: 'success' });

  const notify = useCallback((message, severity = 'success') => {
    setNote({ message, severity });
    setOpen(true);
  }, []);

  const close = (_, reason) => reason !== 'clickaway' && setOpen(false);

  return (
    <NotifyContext.Provider value={notify}>
      {children}
      <Snackbar key={note.message} open={open} autoHideDuration={4000} onClose={close}>
        <Alert severity={note.severity} variant="filled" onClose={close}>{note.message}</Alert>
      </Snackbar>
    </NotifyContext.Provider>
  );
}

export const useNotify = () => useContext(NotifyContext);
