import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Box, Button, Card, CardContent, TextField, Typography, Alert, Stack } from '@mui/material';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ register = false }) {
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login, register: registerUser } = useAuth();
  const navigate = useNavigate();

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (register) await registerUser(form);
      else await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach the server');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box display="flex" justifyContent="center" mt={8} px={2}>
      <Card variant="outlined" sx={{ width: 380, maxWidth: '100%' }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" gutterBottom>
            {register ? 'Create your account' : 'Welcome back'}
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Stack component="form" spacing={2} onSubmit={submit}>
            {register && (
              <TextField label="Username" required value={form.username} onChange={set('username')} />
            )}
            <TextField label="Email" type="email" required value={form.email} onChange={set('email')} />
            <TextField label="Password" type="password" required value={form.password} onChange={set('password')} />
            <Button type="submit" variant="contained" size="large" disabled={busy}>
              {register ? 'Create account' : 'Log in'}
            </Button>
          </Stack>
          <Typography variant="body2" mt={3}>
            {register ? (
              <>Already have an account? <Link to="/login">Log in</Link></>
            ) : (
              <>New here? <Link to="/register">Create an account</Link></>
            )}
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
