import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Container, Stack, TextField, Button, Typography, Alert } from '@mui/material';
import api from '../api';

export default function PostEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', tags: '', content: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api.get(`/posts/${id}`).then(({ data }) =>
      setForm({ title: data.title, tags: data.tags.join(', '), content: data.content })
    );
  }, [id]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      title: form.title,
      content: form.content,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    };
    try {
      const { data } = id ? await api.put(`/posts/${id}`, payload) : await api.post('/posts', payload);
      navigate(`/posts/${data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save the story');
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>{id ? 'Edit story' : 'New story'}</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Stack component="form" spacing={2} onSubmit={submit}>
        <TextField label="Title" required value={form.title} onChange={set('title')} />
        <TextField label="Tags (comma separated)" value={form.tags} onChange={set('tags')} />
        <TextField label="Write your story" required multiline minRows={12} value={form.content} onChange={set('content')} />
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" variant="contained">Publish</Button>
        </Stack>
      </Stack>
    </Container>
  );
}
