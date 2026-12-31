import { useState } from 'react';
import { Alert, Button, Card, CardContent, Container, Stack, TextField, Typography } from '@mui/material';
import { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNotify } from '../context/NotifyContext';

// Card with a form that shows its own error and busy state
function FormCard({ title, button, onSubmit, children }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmit();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card variant="outlined" sx={{ mb: 3 }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" component="h2" mb={2}>{title}</Typography>
        <Stack component="form" spacing={2} onSubmit={submit} alignItems="flex-start">
          {children}
          {error && <Alert severity="error" sx={{ width: '100%' }}>{error}</Alert>}
          <Button type="submit" variant="contained" disabled={busy}>{busy ? 'Saving...' : button}</Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function Settings() {
  const { user, updateProfile, changePassword } = useAuth();
  const notify = useNotify();
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio || '');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 3, md: 5 } }}>
      <Typography variant="h4" component="h1" mb={3}>Settings</Typography>

      <FormCard
        title="Profile"
        button="Save profile"
        onSubmit={async () => {
          await updateProfile({ username, bio });
          notify('Profile saved');
        }}
      >
        <TextField
          fullWidth
          required
          label="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          slotProps={{ htmlInput: { minLength: 3, maxLength: 50 } }}
        />
        <TextField
          fullWidth
          multiline
          minRows={3}
          label="Bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          helperText={`${bio.length}/300`}
          slotProps={{ htmlInput: { maxLength: 300 } }}
        />
      </FormCard>

      <FormCard
        title="Password"
        button="Change password"
        onSubmit={async () => {
          await changePassword(current, next);
          setCurrent('');
          setNext('');
          notify('Password changed. Your other devices were logged out.');
        }}
      >
        <TextField
          fullWidth
          required
          type="password"
          label="Current password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
        <TextField
          fullWidth
          required
          type="password"
          label="New password"
          autoComplete="new-password"
          helperText="At least 6 characters"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          slotProps={{ htmlInput: { minLength: 6 } }}
        />
      </FormCard>
    </Container>
  );
}
