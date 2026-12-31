import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Container, Typography, Stack, Chip, Button, Divider, TextField, Box, Skeleton } from '@mui/material';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import ShareIcon from '@mui/icons-material/ShareOutlined';
import api, { errorMessage, fileUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNotify } from '../context/NotifyContext';
import DeleteCommentButton from '../components/DeleteCommentButton';
import EmptyState from '../components/EmptyState';
import StoryBody from '../components/StoryBody';
import UserAvatar from '../components/UserAvatar';
import { count, longDate, readingTime, timeAgo } from '../utils/format';

export default function PostDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const notify = useNotify();
  const [post, setPost] = useState(null);
  const [error, setError] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    setPost(null);
    setError('');
    api.get(`/posts/${id}`)
      .then((r) => current && setPost(r.data))
      .catch((err) => current && setError(errorMessage(err, 'Could not load the story')));
    return () => { current = false; };
  }, [id]);

  if (error) {
    return <EmptyState title={error} action={<Button component={Link} to="/" variant="contained">Back to stories</Button>} />;
  }
  if (!post) {
    return (
      <Container maxWidth="md" sx={{ py: 5 }}>
        <Skeleton height={70} />
        <Skeleton width="40%" />
        <Skeleton variant="rounded" height={320} sx={{ mt: 4 }} />
      </Container>
    );
  }

  const isOwner = user?.id === post.authorId;
  const liked = !!user && post.likes.includes(user.id);

  const toggleLike = async () => {
    if (!user) return navigate('/login', { state: { from: `/posts/${id}` } });
    try {
      const { data } = await api.post(`/posts/${id}/like`);
      setPost((p) => ({ ...p, likes: data.likes }));
    } catch (err) {
      notify(errorMessage(err), 'error');
    }
  };

  const toggleSave = async () => {
    if (!user) return navigate('/login', { state: { from: `/posts/${id}` } });
    try {
      const { data } = await api[post.saved ? 'delete' : 'put'](`/posts/${id}/save`);
      setPost((p) => ({ ...p, saved: data.saved }));
    } catch (err) {
      notify(errorMessage(err), 'error');
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/posts/${id}`;
    try {
      // Phones have a share menu; elsewhere copy the link
      if (navigator.share) return await navigator.share({ title: post.title, url });
      await navigator.clipboard.writeText(url);
      notify('Link copied');
    } catch (err) {
      if (err.name !== 'AbortError') notify(`Could not share. The link is ${url}`, 'error');
    }
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/posts/${id}/comments`, { text: comment });
      setPost((p) => ({ ...p, comments: [...p.comments, data] }));
      setComment('');
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const deletePost = async () => {
    if (!window.confirm('Delete this story?')) return;
    try {
      await api.delete(`/posts/${id}`);
      notify('Story deleted');
      navigate('/');
    } catch (err) {
      notify(errorMessage(err), 'error');
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 6 } }}>
      <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.75rem' }, mb: 3 }}>{post.title}</Typography>

      <Stack direction="row" spacing={1.5} alignItems="center" mb={3}>
        <Link to={`/profile/${post.authorId}`} aria-label={`${post.authorName}'s profile`}>
          <UserAvatar name={post.authorName} src={post.authorAvatar} size={44} />
        </Link>
        <Box flexGrow={1}>
          <Typography component={Link} to={`/profile/${post.authorId}`} variant="subtitle2" color="text.primary" sx={{ textDecoration: 'none' }}>
            {post.authorName}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {longDate(post.publishedAt || post.createdAt)} · {readingTime(post.content)}
          </Typography>
        </Box>
        {isOwner && (
          <>
            <Button component={Link} to={`/posts/${id}/edit`}>Edit</Button>
            <Button color="error" onClick={deletePost}>Delete</Button>
          </>
        )}
      </Stack>
      <Divider sx={{ mb: 4 }} />

      {post.coverUrl && (
        <Box component="img" src={fileUrl(post.coverUrl)} alt="" sx={{ width: '100%', maxHeight: 460, objectFit: 'cover', borderRadius: 1, mb: 4 }} />
      )}

      {/* The server only stores HTML it has sanitized; older stories are plain text */}
      {post.html
        ? <StoryBody dangerouslySetInnerHTML={{ __html: post.html }} />
        : <StoryBody sx={{ whiteSpace: 'pre-wrap' }}>{post.content}</StoryBody>}

      {post.tags.length > 0 && (
        <Stack direction="row" flexWrap="wrap" gap={1} mt={4}>
          {post.tags.map((t) => (
            <Chip key={t} size="small" label={t} variant="outlined" component={Link} to={`/?tag=${encodeURIComponent(t)}`} clickable />
          ))}
        </Stack>
      )}

      {post.status !== 'draft' && (
        <Stack direction="row" flexWrap="wrap" gap={1} mt={4}>
          <Button
            onClick={toggleLike}
            color="secondary"
            variant="outlined"
            aria-pressed={liked}
            startIcon={liked ? <FavoriteIcon /> : <FavoriteBorderIcon />}
          >
            {count(post.likes.length, 'like')}
          </Button>
          <Button onClick={toggleSave} variant="outlined" aria-pressed={!!post.saved} startIcon={post.saved ? <BookmarkIcon /> : <BookmarkBorderIcon />}>
            {post.saved ? 'Saved' : 'Save'}
          </Button>
          <Button onClick={share} variant="outlined" startIcon={<ShareIcon />}>Share</Button>
        </Stack>
      )}

      <Divider sx={{ my: 4 }} />

      <Typography variant="h6" component="h2" gutterBottom>Comments ({post.comments.length})</Typography>

      {user ? (
        <Stack component="form" direction="row" spacing={1} mb={3} onSubmit={addComment}>
          <TextField
            fullWidth
            size="small"
            placeholder="Write a comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 1000, 'aria-label': 'Write a comment' } }}
          />
          <Button type="submit" variant="contained" disabled={busy || !comment.trim()}>Post</Button>
        </Stack>
      ) : (
        <Typography variant="body2" mb={3}>
          <Link to="/login" state={{ from: `/posts/${id}` }}>Log in</Link> to comment.
        </Typography>
      )}

      <Stack spacing={2.5}>
        {post.comments.map((c) => (
          <Stack key={c._id} direction="row" spacing={1.5} alignItems="flex-start">
            <UserAvatar name={c.authorName} src={c.authorAvatar} size={34} />
            <Box>
              <Typography variant="subtitle2">
                {c.authorName}
                <Typography component="span" variant="caption" color="text.secondary" ml={1}>{timeAgo(c.createdAt)}</Typography>
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{c.text}</Typography>
            </Box>
            <DeleteCommentButton
              path={`/posts/${id}`}
              post={post}
              comment={c}
              onDeleted={(cid) => setPost((p) => ({ ...p, comments: p.comments.filter((x) => x._id !== cid) }))}
            />
          </Stack>
        ))}
      </Stack>
    </Container>
  );
}
