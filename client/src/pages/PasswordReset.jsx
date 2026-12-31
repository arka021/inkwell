import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import api, { errorMessage } from '../api';
import { useNotify } from '../context/NotifyContext';

// /forgot-password asks for an email; /reset-password#<token> (the emailed link) sets a new password
export default function PasswordReset({ reset = false }) {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const notify = useNotify();
  const [value, setValue] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setResult(null);
    setBusy(true);
    try {
      if (reset) {
        const { data } = await api.post('/auth/reset', { token: hash.slice(1), password: value });
        notify(data.message);
        navigate('/login', { replace: true });
      } else {
        const { data } = await api.post('/auth/forgot', { email: value });
        setResult({ severity: 'success', message: data.message });
      }
    } catch (err) {
      setResult({ severity: 'error', message: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box display="flex" justifyContent="center" mt={8} px={2}>
      <Card variant="outlined" sx={{ width: 380, maxWidth: '100%' }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" component="h1" gutterBottom>{reset ? 'Choose a new password' : 'Forgot your password?'}</Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            {reset ? 'You will be logged out on every device.' : 'Enter your email and we will send you a link to reset it.'}
          </Typography>
          <Stack component="form" spacing={2} onSubmit={submit}>
            {reset ? (
              <TextField
                key="password"
                required
                type="password"
                label="New password"
                autoComplete="new-password"
                helperText="At least 6 characters"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                slotProps={{ htmlInput: { minLength: 6 } }}
              />
            ) : (
              <TextField key="email" required type="email" label="Email" autoComplete="email" value={value} onChange={(e) => setValue(e.target.value)} />
            )}
            {result && <Alert severity={result.severity}>{result.message}</Alert>}
            <Button type="submit" variant="contained" size="large" disabled={busy}>{reset ? 'Save password' : 'Send link'}</Button>
          </Stack>
          <Typography variant="body2" mt={3}>
            {reset ? <Link to="/forgot-password">Ask for a new link</Link> : <Link to="/login">Back to log in</Link>}
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
