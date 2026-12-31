import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, Stack, TextField, Button, IconButton, Box, Alert, Divider } from '@mui/material';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import CloseIcon from '@mui/icons-material/Close';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';

// "What's on your mind?" box: text, a photo, or both
export default function PostComposer({ onPosted }) {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    if (!image) return setPreview(null);
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const pickImage = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setError('Image must be 5 MB or smaller');
    setError('');
    setImage(file);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim() && !image) return;
    setBusy(true);
    setError('');
    try {
      const body = new FormData();
      body.append('text', text);
      if (image) body.append('image', image);
      const { data } = await api.post('/feed', body);
      setText('');
      setImage(null);
      onPosted?.(data);
    } catch (err) {
      setError(errorMessage(err, 'Could not post, please try again'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card variant="outlined" sx={{ mb: 3 }}>
      <CardContent component="form" onSubmit={submit}>
        <Stack direction="row" spacing={1.5} alignItems="flex-start">
          <UserAvatar name={user.username} src={user.avatarUrl} />
          <TextField
            fullWidth
            multiline
            minRows={2}
            placeholder={`What's on your mind, ${user.username}?`}
            slotProps={{ htmlInput: { maxLength: 5000, 'aria-label': 'Post text' } }}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </Stack>

        {preview && (
          <Box position="relative" mt={2}>
            <Box component="img" src={preview} alt="Selected photo" sx={{ width: '100%', maxHeight: 400, objectFit: 'contain', borderRadius: 1, bgcolor: 'action.hover' }} />
            <IconButton
              size="small"
              aria-label="Remove photo"
              onClick={() => setImage(null)}
              sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'background.paper', '&:hover': { bgcolor: 'background.paper' } }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
        )}

        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}

        <Divider sx={{ my: 2 }} />
        <Stack direction="row" justifyContent="space-between">
          <Button startIcon={<PhotoLibraryIcon />} color="secondary" onClick={() => fileInput.current.click()}>
            Photo
          </Button>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/gif,image/webp" hidden onChange={pickImage} />
          <Button type="submit" variant="contained" disabled={busy || (!text.trim() && !image)}>
            {busy ? 'Posting...' : 'Post'}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
