import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Box, Button, Card, CardContent, TextField, Typography, Alert, Stack } from '@mui/material';
import { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ register = false }) {
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login, register: registerUser } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (register) await registerUser(form);
      else await login(form.email, form.password);
      navigate(state?.from || '/', { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Could not reach the server'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box display="flex" justifyContent="center" mt={8} px={2}>
      <Card variant="outlined" sx={{ width: 380, maxWidth: '100%' }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" component="h1" gutterBottom>
            {register ? 'Create your account' : 'Welcome back'}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            {register ? 'Write stories, share posts and chat with friends.' : 'Log in to continue to Inkwell.'}
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Stack component="form" spacing={2} onSubmit={submit}>
            {register && (
              <TextField
                label="Username"
                required
                autoComplete="username"
                value={form.username}
                onChange={set('username')}
                slotProps={{ htmlInput: { minLength: 3, maxLength: 50 } }}
              />
            )}
            <TextField label="Email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
            <TextField
              label="Password"
              type="password"
              required
              autoComplete={register ? 'new-password' : 'current-password'}
              helperText={register ? 'At least 6 characters' : undefined}
              value={form.password}
              onChange={set('password')}
              slotProps={{ htmlInput: { minLength: register ? 6 : undefined } }}
            />
            <Button type="submit" variant="contained" size="large" disabled={busy}>
              {register ? 'Create account' : 'Log in'}
            </Button>
          </Stack>
          {!register && <Typography variant="body2" mt={2}><Link to="/forgot-password">Forgot your password?</Link></Typography>}
          <Typography variant="body2" mt={register ? 3 : 1}>
            {register ? (
              <>Already have an account? <Link to="/login" state={state}>Log in</Link></>
            ) : (
              <>New here? <Link to="/register" state={state}>Create an account</Link></>
            )}
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
