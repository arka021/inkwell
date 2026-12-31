import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Container, Stack, TextField, Button, Typography, Alert, Box, Skeleton } from '@mui/material';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import api, { errorMessage, fileUrl } from '../api';
import RichEditor from '../components/RichEditor';
import { useNotify } from '../context/NotifyContext';
import { IMAGE_TYPES, imageError } from '../utils/format';

// Older stories are plain text: turn each line into a paragraph
const textToHtml = (text) => {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped.split('\n').map((line) => `<p>${line}</p>`).join('');
};

export default function PostEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useNotify();
  const fileInput = useRef(null);
  const [form, setForm] = useState(id ? null : { title: '', tags: '', html: '', coverUrl: null, status: 'draft' });
  const [cover, setCover] = useState(null); // newly picked file
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    let current = true;
    api.get(`/posts/${id}`)
      .then(({ data }) => current && setForm({
        title: data.title,
        tags: data.tags.join(', '),
        html: data.html ?? textToHtml(data.content),
        coverUrl: data.coverUrl,
        status: data.status,
      }))
      .catch((err) => current && setError(errorMessage(err, 'Could not load the story')));
    return () => { current = false; };
  }, [id]);

  useEffect(() => {
    if (!cover) return setPreview(null);
    const url = URL.createObjectURL(cover);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [cover]);

  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const pickCover = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const problem = imageError(file);
    setError(problem);
    if (!problem) setCover(file);
  };

  const removeCover = () => {
    setCover(null);
    change('coverUrl', null);
  };

  const save = async (status) => {
    setError('');
    if (status === 'published' && !form.title.trim()) return setError('Please add a title');
    setBusy(true);
    const body = new FormData();
    body.append('title', form.title);
    body.append('html', form.html);
    body.append('status', status);
    body.append('tags', JSON.stringify(form.tags.split(',')));
    if (cover) body.append('cover', cover);
    else if (!form.coverUrl) body.append('removeCover', 'true');
    try {
      const { data } = id ? await api.put(`/posts/${id}`, body) : await api.post('/posts', body);
      if (status === 'draft') {
        notify('Draft saved');
        navigate('/drafts');
      } else {
        notify(id && form.status === 'published' ? 'Story updated' : 'Story published');
        navigate(`/posts/${data._id}`);
      }
    } catch (err) {
      setError(errorMessage(err, 'Could not save the story'));
      setBusy(false);
    }
  };

  const coverSrc = preview || fileUrl(form?.coverUrl);
  const isDraft = form?.status === 'draft';

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <Typography variant="h4" component="h1" gutterBottom>{id ? 'Edit story' : 'New story'}</Typography>
      {!form ? (
        error ? <Alert severity="error">{error}</Alert> : <Skeleton variant="rounded" height={420} />
      ) : (
        <Stack
          component="form"
          spacing={2}
          onSubmit={(e) => {
            e.preventDefault();
            save('published');
          }}
        >
          {coverSrc && (
            <Box component="img" src={coverSrc} alt="Cover" sx={{ width: '100%', maxHeight: 360, objectFit: 'cover', borderRadius: 1 }} />
          )}
          <Stack direction="row" spacing={1}>
            <Button color="secondary" startIcon={<PhotoLibraryIcon />} onClick={() => fileInput.current.click()}>
              {coverSrc ? 'Change cover' : 'Add cover photo'}
            </Button>
            {coverSrc && <Button color="inherit" onClick={removeCover}>Remove cover</Button>}
            <input ref={fileInput} type="file" accept={IMAGE_TYPES} hidden onChange={pickCover} />
          </Stack>

          <TextField
            label="Title"
            value={form.title}
            onChange={(e) => change('title', e.target.value)}
            slotProps={{ htmlInput: { maxLength: 200 } }}
          />
          <TextField label="Tags (comma separated)" value={form.tags} onChange={(e) => change('tags', e.target.value)} />
          <RichEditor initialHtml={form.html} onChange={(html) => change('html', html)} />

          {error && <Alert severity="error">{error}</Alert>}
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button onClick={() => navigate(-1)}>Cancel</Button>
            {isDraft && <Button variant="outlined" disabled={busy} onClick={() => save('draft')}>Save draft</Button>}
            <Button type="submit" variant="contained" disabled={busy}>
              {busy ? 'Saving...' : isDraft ? 'Publish' : 'Save changes'}
            </Button>
          </Stack>
        </Stack>
      )}
    </Container>
  );
}
