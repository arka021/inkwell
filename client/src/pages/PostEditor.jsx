import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Container, Stack, TextField, Button, Typography, Alert } from '@mui/material';
import api, { errorMessage } from '../api';
import { useNotify } from '../context/NotifyContext';

export default function PostEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', tags: '', content: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const notify = useNotify();

  useEffect(() => {
    if (!id) return;
    api.get(`/posts/${id}`).then(({ data }) =>
      setForm({ title: data.title, tags: data.tags.join(', '), content: data.content })
    ).catch((err) => setError(errorMessage(err, 'Could not load the story')));
  }, [id]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const payload = {
      title: form.title,
      content: form.content,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    };
    try {
      const { data } = id ? await api.put(`/posts/${id}`, payload) : await api.post('/posts', payload);
      notify(id ? 'Story updated' : 'Story published');
      navigate(`/posts/${data._id}`);
    } catch (err) {
      setError(errorMessage(err, 'Could not save the story'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>{id ? 'Edit story' : 'New story'}</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Stack component="form" spacing={2} onSubmit={submit}>
        <TextField label="Title" required slotProps={{ htmlInput: { maxLength: 200 } }} value={form.title} onChange={set('title')} />
        <TextField label="Tags (comma separated)" value={form.tags} onChange={set('tags')} />
        <TextField label="Write your story" required multiline minRows={12} value={form.content} onChange={set('content')} />
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={busy}>{busy ? 'Saving...' : id ? 'Save changes' : 'Publish'}</Button>
        </Stack>
      </Stack>
    </Container>
  );
}
