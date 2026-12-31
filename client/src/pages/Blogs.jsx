import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, Chip, Container, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import StoryList from '../components/StoryList';
import { useAuth } from '../context/AuthContext';

export default function Blogs() {
  const { user } = useAuth();
  // Search, tag and page live in the URL, so Back and shared links work
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const tag = params.get('tag') || '';
  const sort = params.get('sort') === 'popular' ? 'popular' : '';
  const page = Number(params.get('page')) || 1;

  const [input, setInput] = useState(search);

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

      <Stack direction="row" spacing={1} mb={3}>
        <Chip label="Latest" color={sort ? 'default' : 'primary'} aria-pressed={!sort} onClick={() => update({ sort: '', page: '' })} />
        <Chip label="Popular" color={sort ? 'primary' : 'default'} aria-pressed={!!sort} onClick={() => update({ sort: 'popular', page: '' })} />
      </Stack>

      {tag && <Chip label={`Tag: ${tag}`} color="primary" onDelete={() => update({ tag: '', page: '' })} sx={{ mb: 3 }} />}

      <StoryList
        search={search}
        tag={tag}
        sort={sort}
        page={page}
        onPage={(v) => update({ page: v > 1 ? String(v) : '' })}
        emptyTitle={filtered ? 'No matching stories' : 'No stories yet'}
        emptyText={filtered ? 'Try another word or clear the filter.' : 'Be the first to write one.'}
      />
    </Container>
  );
}
