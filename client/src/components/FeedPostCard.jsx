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
import api, { errorMessage, fileUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNotify } from '../context/NotifyContext';
import { count, timeAgo } from '../utils/format';
import DeleteCommentButton from './DeleteCommentButton';
import UserAvatar from './UserAvatar';

const profileLink = (id) => `/profile/${id}`;

export default function FeedPostCard({ post, onChange, onDelete, commentsOpen = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const notify = useNotify();
  const [showComments, setShowComments] = useState(commentsOpen);
  const [comment, setComment] = useState('');
  const [draft, setDraft] = useState(null); // text being edited, or null
  const [menuAnchor, setMenuAnchor] = useState(null);

  // Your own picture updates right away after you change it
  const avatarOf = (authorId, src) => (authorId === user?.id ? user.avatarUrl : src);
  const liked = !!user && post.likes.includes(user.id);
  const isOwner = user?.id === post.authorId;

  const toggleLike = async () => {
    if (!user) return navigate('/login');
    try {
      const { data } = await api.post(`/feed/${post._id}/like`);
      onChange({ ...post, likes: data.likes });
    } catch (err) {
      notify(errorMessage(err), 'error');
    }
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      const { data } = await api.post(`/feed/${post._id}/comments`, { text: comment });
      setComment('');
      onChange({ ...post, comments: [...post.comments, data] });
    } catch (err) {
      notify(errorMessage(err), 'error');
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch(`/feed/${post._id}`, { text: draft });
      onChange(data);
      setDraft(null);
    } catch (err) {
      notify(errorMessage(err), 'error');
    }
  };

  const remove = async () => {
    setMenuAnchor(null);
    if (!window.confirm('Delete this post?')) return;
    try {
      await api.delete(`/feed/${post._id}`);
      onDelete(post._id);
      notify('Post deleted');
    } catch (err) {
      notify(errorMessage(err), 'error');
    }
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
        subheader={<Link to={`/feed/${post._id}`} style={{ color: 'inherit', textDecoration: 'none' }}>{timeAgo(post.createdAt)}{post.editedAt && ' · Edited'}</Link>}
        action={
          isOwner && (
            <>
              <IconButton aria-label="Post options" onClick={(e) => setMenuAnchor(e.currentTarget)}>
                <MoreHorizIcon />
              </IconButton>
              <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
                <MenuItem
                  onClick={() => {
                    setMenuAnchor(null);
                    setDraft(post.text);
                  }}
                >
                  Edit post
                </MenuItem>
                <MenuItem onClick={remove} sx={{ color: 'error.main' }}>Delete post</MenuItem>
              </Menu>
            </>
          )
        }
      />

      {draft !== null && (
        <CardContent component="form" onSubmit={saveEdit} sx={{ pt: 0 }}>
          <TextField
            fullWidth
            multiline
            minRows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 5000, 'aria-label': 'Edit post text' } }}
          />
          <Stack direction="row" spacing={1} justifyContent="flex-end" mt={1}>
            <Button onClick={() => setDraft(null)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={!draft.trim() && !post.imageUrl}>Save</Button>
          </Stack>
        </CardContent>
      )}

      {draft === null && post.text && (
        <CardContent sx={{ pt: 0 }}>
          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>{post.text}</Typography>
        </CardContent>
      )}

      {post.imageUrl && (
        <CardMedia
          component="img"
          image={fileUrl(post.imageUrl)}
          alt={`Photo by ${post.authorName}`}
          sx={{ maxHeight: 600, objectFit: 'contain', bgcolor: 'action.hover' }}
        />
      )}

      <Stack direction="row" justifyContent="space-between" px={2} py={1}>
        <Typography variant="body2" color="text.secondary">
          {post.likes.length > 0 && count(post.likes.length, 'like')}
        </Typography>
        {post.comments.length > 0 && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ cursor: 'pointer' }}
            onClick={() => setShowComments((v) => !v)}
          >
            {count(post.comments.length, 'comment')}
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
                <Box sx={{ bgcolor: 'action.hover', borderRadius: 3, px: 1.5, py: 0.75 }}>
                  <Typography component={Link} to={profileLink(c.authorId)} variant="subtitle2" color="text.primary" sx={{ textDecoration: 'none' }}>
                    {c.authorName}
                  </Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{c.text}</Typography>
                </Box>
                <DeleteCommentButton
                  path={`/feed/${post._id}`}
                  post={post}
                  comment={c}
                  onDeleted={(cid) => onChange({ ...post, comments: post.comments.filter((x) => x._id !== cid) })}
                />
              </Stack>
            ))}
          </Stack>

          {user ? (
            <Stack component="form" direction="row" spacing={1} alignItems="center" onSubmit={addComment}>
              <UserAvatar name={user.username} src={user.avatarUrl} size={32} />
              <TextField fullWidth size="small" placeholder="Write a comment..." slotProps={{ htmlInput: { maxLength: 1000, 'aria-label': 'Write a comment' } }} value={comment} onChange={(e) => setComment(e.target.value)} />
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
