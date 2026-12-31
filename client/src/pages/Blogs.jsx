import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Container, Typography, Stack, Button, TextField, Card, CardActionArea,
  CardContent, CardMedia, Chip, Pagination, Box, InputAdornment, Skeleton,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import api, { fileUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/EmptyState';
import UserAvatar from '../components/UserAvatar';
import { count, longDate, readingTime } from '../utils/format';

const clamp = (lines) => ({
  display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden',
});

function StoryCard({ post, onTag }) {
  return (
    <Card variant="outlined" sx={{ mb: 2, transition: 'border-color .15s', '&:hover': { borderColor: 'primary.main' } }}>
      <CardActionArea component={Link} to={`/posts/${post._id}`}>
        {post.coverUrl && <CardMedia component="img" image={fileUrl(post.coverUrl)} alt="" loading="lazy" sx={{ height: 220 }} />}
        <CardContent sx={{ p: 3, pb: post.tags.length ? 1.5 : 3 }}>
          <Stack direction="row" spacing={1} alignItems="center" mb={1.5}>
            <UserAvatar name={post.authorName} src={post.authorAvatar} size={28} />
            <Typography variant="body2" color="text.secondary">
              <Box component="span" color="text.primary" fontWeight={600}>{post.authorName}</Box>
              {' · '}{longDate(post.publishedAt)}
            </Typography>
          </Stack>
          <Typography variant="h5" component="h2" gutterBottom sx={clamp(2)}>{post.title}</Typography>
          <Typography color="text.secondary" sx={clamp(3)}>{post.content}</Typography>
          <Typography variant="body2" color="text.secondary" mt={2}>
            {readingTime(post.content)} · {count(post.likes.length, 'like')} · {count(post.comments.length, 'comment')}
          </Typography>
        </CardContent>
      </CardActionArea>
      {post.tags.length > 0 && (
        <Stack direction="row" flexWrap="wrap" gap={1} px={3} pb={2.5}>
          {post.tags.map((t) => <Chip key={t} size="small" label={t} variant="outlined" onClick={() => onTag(t)} />)}
        </Stack>
      )}
    </Card>
  );
}

export default function Blogs() {
  const { user } = useAuth();
  // Search, tag and page live in the URL, so Back and shared links work
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const tag = params.get('tag') || '';
  const page = Number(params.get('page')) || 1;

  const [input, setInput] = useState(search);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const update = (changes, options) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
      return next;
    }, options);

  useEffect(() => setInput(search), [search]);

  // Wait until typing pauses before searching
  useEffect(() => {
    if (input.trim() === search) return;
    const timer = setTimeout(() => update({ search: input.trim(), page: '' }, { replace: true }), 350);
    return () => clearTimeout(timer);
  }, [input]);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    api.get('/posts', { params: { search, tag, page }, signal: controller.signal })
      .then((r) => setData(r.data))
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [search, tag, page, attempt]);

  const filtered = search || tag;

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">Stories</Typography>
        {user && <Button component={Link} to="/new" variant="contained" startIcon={<AddIcon />}>Write</Button>}
      </Stack>

      <TextField
        fullWidth
        placeholder="Search stories"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        sx={{ mb: 3 }}
        slotProps={{
          htmlInput: { 'aria-label': 'Search stories' },
          input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> },
        }}
      />

      {tag && <Chip label={`Tag: ${tag}`} color="primary" onDelete={() => update({ tag: '', page: '' })} sx={{ mb: 3 }} />}

      {failed ? (
        <EmptyState
          title="Could not load stories"
          text="Check your connection and try again."
          action={<Button variant="outlined" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}
        />
      ) : !data ? (
        [1, 2, 3].map((n) => <Skeleton key={n} variant="rounded" height={190} sx={{ mb: 2 }} />)
      ) : data.posts.length === 0 ? (
        <EmptyState
          title={filtered ? 'No matching stories' : 'No stories yet'}
          text={filtered ? 'Try another word or clear the filter.' : 'Be the first to write one.'}
        />
      ) : (
        data.posts.map((p) => <StoryCard key={p._id} post={p} onTag={(t) => update({ tag: t, page: '' })} />)
      )}

      {!failed && data?.pages > 1 && (
        <Box display="flex" justifyContent="center" mt={3}>
          <Pagination
            count={data.pages}
            page={page}
            onChange={(_, v) => {
              update({ page: v > 1 ? String(v) : '' });
              window.scrollTo(0, 0);
            }}
          />
        </Box>
      )}
    </Container>
  );
}
