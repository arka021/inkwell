import { useState } from 'react';
import { IconButton, Tooltip } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNotify } from '../context/NotifyContext';

// Shown on your own comments and on every comment under your own post.
// path: "/posts/<id>" or "/feed/<id>"
export default function DeleteCommentButton({ path, post, comment, onDeleted }) {
  const { user } = useAuth();
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  if (!user || (user.id !== comment.authorId && user.id !== post.authorId)) return null;

  const remove = async () => {
    if (!window.confirm('Delete this comment?')) return;
    setBusy(true);
    try {
      await api.delete(`${path}/comments/${comment._id}`);
      onDeleted(comment._id);
    } catch (err) {
      notify(errorMessage(err), 'error');
      setBusy(false);
    }
  };

  return (
    <Tooltip title="Delete comment">
      <IconButton size="small" aria-label="Delete comment" onClick={remove} disabled={busy}><CloseIcon fontSize="inherit" /></IconButton>
    </Tooltip>
  );
}
