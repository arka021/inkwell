import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, CardActionArea, CardContent, Container, Skeleton, Stack, Typography } from '@mui/material';
import api, { errorMessage } from '../api';
import EmptyState from '../components/EmptyState';
import { useNotify } from '../context/NotifyContext';
import { timeAgo } from '../utils/format';

export default function Drafts() {
  const notify = useNotify();
  const [drafts, setDrafts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/posts/drafts').then((r) => setDrafts(r.data)).catch((err) => setError(errorMessage(err, 'Could not load drafts')));
  }, []);

  const remove = async (id) => {
    if (!window.confirm('Delete this draft?')) return;
    try {
      await api.delete(`/posts/${id}`);
      setDrafts((prev) => prev.filter((d) => d._id !== id));
      notify('Draft deleted');
    } catch (err) {
      notify(errorMessage(err), 'error');
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <Typography variant="h4" component="h1" mb={3}>Drafts</Typography>
      {error ? (
        <EmptyState title={error} />
      ) : !drafts ? (
        <Skeleton variant="rounded" height={100} />
      ) : drafts.length === 0 ? (
        <EmptyState
          title="No drafts"
          text="Stories you save without publishing appear here."
          action={<Button component={Link} to="/new" variant="contained">Write a story</Button>}
        />
      ) : (
        drafts.map((d) => (
          <Card key={d._id} variant="outlined" sx={{ mb: 2 }}>
            <Stack direction="row" alignItems="center">
              <CardActionArea component={Link} to={`/posts/${d._id}/edit`}>
                <CardContent>
                  <Typography variant="h6" component="h2">{d.title}</Typography>
                  <Typography variant="body2" color="text.secondary">Last saved: {timeAgo(d.updatedAt)}</Typography>
                </CardContent>
              </CardActionArea>
              <Button color="error" onClick={() => remove(d._id)} sx={{ mx: 1 }}>Delete</Button>
            </Stack>
          </Card>
        ))
      )}
    </Container>
  );
}
