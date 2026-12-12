import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Card, CardHeader, CardContent, CardMedia, Typography, Stack, Button, Divider,
  TextField, Box, IconButton, Menu, MenuItem,
} from '@mui/material';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import api, { fileUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';

export function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(date).toLocaleDateString();
}

const profileLink = (id) => `/profile/${id}`;

export default function FeedPostCard({ post, onChange, onDelete }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const [menuAnchor, setMenuAnchor] = useState(null);

  // Your own picture updates right away after you change it
  const avatarOf = (authorId, src) => (authorId === user?.id ? user.avatarUrl : src);
  const liked = !!user && post.likes.includes(user.id);
  const isOwner = user?.id === post.authorId;

  const toggleLike = async () => {
    if (!user) return navigate('/login');
    const { data } = await api.post(`/feed/${post._id}/like`);
    onChange({ ...post, likes: data.likes });
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    const { data } = await api.post(`/feed/${post._id}/comments`, { text: comment });
    setComment('');
    onChange({ ...post, comments: [...post.comments, data] });
  };

  const remove = async () => {
    setMenuAnchor(null);
    if (!window.confirm('Delete this post?')) return;
    await api.delete(`/feed/${post._id}`);
    onDelete(post._id);
  };

  return (
    <Card variant="outlined" sx={{ mb: 2 }}>
      <CardHeader
        avatar={
          <Link to={profileLink(post.authorId)}>
            <UserAvatar name={post.authorName} src={avatarOf(post.authorId, post.authorAvatar)} />
          </Link>
        }
        title={
          <Typography component={Link} to={profileLink(post.authorId)} variant="subtitle2" color="text.primary" sx={{ textDecoration: 'none' }}>
            {post.authorName}
          </Typography>
        }
        subheader={timeAgo(post.createdAt)}
        action={
          isOwner && (
            <>
              <IconButton aria-label="Post options" onClick={(e) => setMenuAnchor(e.currentTarget)}>
                <MoreHorizIcon />
              </IconButton>
              <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
                <MenuItem onClick={remove} sx={{ color: 'error.main' }}>Delete post</MenuItem>
              </Menu>
            </>
          )
        }
      />

      {post.text && (
        <CardContent sx={{ pt: 0 }}>
          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>{post.text}</Typography>
        </CardContent>
      )}

      {post.imageUrl && (
        <CardMedia
          component="img"
          image={fileUrl(post.imageUrl)}
          alt={`Photo by ${post.authorName}`}
          sx={{ maxHeight: 600, objectFit: 'contain', bgcolor: 'grey.100' }}
        />
      )}

      <Stack direction="row" justifyContent="space-between" px={2} py={1}>
        <Typography variant="body2" color="text.secondary">
          {post.likes.length > 0 && `${post.likes.length} ${post.likes.length === 1 ? 'like' : 'likes'}`}
        </Typography>
        {post.comments.length > 0 && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ cursor: 'pointer' }}
            onClick={() => setShowComments((v) => !v)}
          >
            {post.comments.length} {post.comments.length === 1 ? 'comment' : 'comments'}
          </Typography>
        )}
      </Stack>

      <Divider sx={{ mx: 2 }} />
      <Stack direction="row" px={1} py={0.5}>
        <Button fullWidth color={liked ? 'primary' : 'inherit'} startIcon={liked ? <ThumbUpIcon /> : <ThumbUpOutlinedIcon />} onClick={toggleLike}>
          Like
        </Button>
        <Button fullWidth color="inherit" startIcon={<ChatBubbleOutlineIcon />} onClick={() => setShowComments(true)}>
          Comment
        </Button>
      </Stack>

      {showComments && (
        <Box px={2} pb={2}>
          <Divider sx={{ mb: 2 }} />
          <Stack spacing={1.5} mb={user ? 2 : 0}>
            {post.comments.map((c) => (
              <Stack key={c._id} direction="row" spacing={1} alignItems="flex-start">
                <Link to={profileLink(c.authorId)}>
                  <UserAvatar name={c.authorName} src={avatarOf(c.authorId, c.authorAvatar)} size={32} />
                </Link>
                <Box sx={{ bgcolor: 'grey.100', borderRadius: 3, px: 1.5, py: 0.75 }}>
                  <Typography component={Link} to={profileLink(c.authorId)} variant="subtitle2" color="text.primary" sx={{ textDecoration: 'none' }}>
                    {c.authorName}
                  </Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{c.text}</Typography>
                </Box>
              </Stack>
            ))}
          </Stack>

          {user ? (
            <Stack component="form" direction="row" spacing={1} alignItems="center" onSubmit={addComment}>
              <UserAvatar name={user.username} src={user.avatarUrl} size={32} />
              <TextField fullWidth size="small" placeholder="Write a comment..." value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button type="submit" variant="contained" disabled={!comment.trim()}>Send</Button>
            </Stack>
          ) : (
            <Typography variant="body2"><Link to="/login">Log in</Link> to comment.</Typography>
          )}
        </Box>
      )}
    </Card>
  );
}
