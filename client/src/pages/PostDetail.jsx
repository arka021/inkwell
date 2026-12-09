import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Container, Typography, Stack, Chip, Button, Divider, TextField, Box, IconButton } from '@mui/material';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function PostDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [comment, setComment] = useState('');

  const load = () => api.get(`/posts/${id}`).then((r) => setPost(r.data));

  useEffect(() => {
    load();
  }, [id]);

  if (!post) {
    return <Container sx={{ py: 4 }}><Typography>Loading...</Typography></Container>;
  }

  const isOwner = user?.id === post.authorId;
  const liked = !!user && post.likes.includes(user.id);

  const toggleLike = async () => {
    if (!user) return navigate('/login');
    await api.post(`/posts/${id}/like`);
    load();
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    await api.post(`/posts/${id}/comments`, { text: comment });
    setComment('');
    load();
  };

  const deletePost = async () => {
    if (!window.confirm('Delete this story?')) return;
    await api.delete(`/posts/${id}`);
    navigate('/');
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>{post.title}</Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        By {post.authorName} · {new Date(post.createdAt).toLocaleDateString()}
      </Typography>
      <Stack direction="row" spacing={1} mb={3}>
        {post.tags.map((t) => <Chip key={t} size="small" label={t} variant="outlined" />)}
      </Stack>

      <Typography
        variant="body1"
        sx={{ fontFamily: '"Source Serif 4", Georgia, serif', fontSize: '1.125rem', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}
      >
        {post.content}
      </Typography>

      <Stack direction="row" alignItems="center" spacing={2} mt={4}>
        <IconButton onClick={toggleLike} color="secondary" aria-label="Like">
          {liked ? <FavoriteIcon /> : <FavoriteBorderIcon />}
        </IconButton>
        <Typography variant="body2">{post.likes.length} likes</Typography>
        {isOwner && (
          <>
            <Box flexGrow={1} />
            <Button component={Link} to={`/posts/${id}/edit`}>Edit</Button>
            <Button color="error" onClick={deletePost}>Delete</Button>
          </>
        )}
      </Stack>

      <Divider sx={{ my: 4 }} />

      <Typography variant="h6" gutterBottom>
        Comments ({post.comments.length})
      </Typography>

      {user ? (
        <Stack component="form" direction="row" spacing={1} mb={3} onSubmit={addComment}>
          <TextField fullWidth size="small" placeholder="Write a comment" value={comment} onChange={(e) => setComment(e.target.value)} />
          <Button type="submit" variant="contained">Post</Button>
        </Stack>
      ) : (
        <Typography variant="body2" mb={3}>
          <Link to="/login">Log in</Link> to comment.
        </Typography>
      )}

      <Stack spacing={2}>
        {post.comments.map((c) => (
          <Box key={c._id}>
            <Typography variant="subtitle2">{c.authorName}</Typography>
            <Typography variant="body2">{c.text}</Typography>
          </Box>
        ))}
      </Stack>
    </Container>
  );
}
