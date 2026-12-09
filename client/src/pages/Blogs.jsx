import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Container, Typography, Stack, Button, TextField, Card, CardActionArea,
  CardContent, Chip, Pagination, Box,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function Blogs() {
  const { user } = useAuth();
  const [data, setData] = useState({ posts: [], pages: 1 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get('/posts', { params: { search, page } }).then((r) => setData(r.data));
  }, [search, page]);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Stories</Typography>
        {user && (
          <Button component={Link} to="/new" variant="contained" startIcon={<AddIcon />}>
            Write
          </Button>
        )}
      </Stack>

      <TextField
        fullWidth
        placeholder="Search stories"
        value={search}
        onChange={(e) => {
          setPage(1);
          setSearch(e.target.value);
        }}
        sx={{ mb: 3 }}
      />

      {data.posts.length === 0 && (
        <Typography color="text.secondary">No stories yet. Be the first to write one.</Typography>
      )}

      {data.posts.map((p) => (
        <Card key={p._id} variant="outlined" sx={{ mb: 2 }}>
          <CardActionArea component={Link} to={`/posts/${p._id}`}>
            <CardContent>
              <Typography variant="h6">{p.title}</Typography>
              <Typography variant="caption" color="text.secondary">
                {p.authorName} · {new Date(p.createdAt).toLocaleDateString()} · {p.likes.length} likes
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }} noWrap>
                {p.content}
              </Typography>
              <Stack direction="row" spacing={1} mt={1.5}>
                {p.tags.map((t) => (
                  <Chip key={t} size="small" label={t} variant="outlined" />
                ))}
              </Stack>
            </CardContent>
          </CardActionArea>
        </Card>
      ))}

      {data.pages > 1 && (
        <Box display="flex" justifyContent="center" mt={3}>
          <Pagination count={data.pages} page={page} onChange={(_, v) => setPage(v)} />
        </Box>
      )}
    </Container>
  );
}
