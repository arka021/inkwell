import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Box, IconButton, ListItemAvatar, ListItemText, Menu, MenuItem, Tooltip, Typography } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import { useSocket } from '../context/SocketContext';
import { timeAgo } from '../utils/format';
import UserAvatar from './UserAvatar';

const describe = (n) => {
  if (n.type === 'follow') return 'started following you';
  const what = n.postKind === 'story' ? 'your story' : 'your post';
  return n.type === 'like' ? `liked ${what}` : `commented on ${what}`;
};

const linkOf = (n) => {
  if (n.type === 'follow') return `/profile/${n.actorId}`;
  return n.postKind === 'story' ? `/posts/${n.postId}` : `/feed/${n.postId}`;
};

export default function NotificationsMenu() {
  const { notifications, markNotificationsRead } = useSocket();
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState(null);

  // They count as seen once the list has been closed, so new ones stay highlighted while it is open
  const close = () => {
    setAnchor(null);
    if (notifications.unread) markNotificationsRead();
  };

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label={`Notifications, ${notifications.unread} new`}>
          <Badge badgeContent={notifications.unread} color="secondary"><NotificationsIcon /></Badge>
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 360, maxWidth: 'calc(100vw - 32px)', maxHeight: 480 } } }}
      >
        {notifications.items.length === 0 && (
          <Box px={2} py={3} textAlign="center"><Typography color="text.secondary">No notifications yet</Typography></Box>
        )}
        {notifications.items.map((n) => (
          <MenuItem
            key={n._id}
            onClick={() => {
              close();
              navigate(linkOf(n));
            }}
            sx={{ whiteSpace: 'normal', bgcolor: n.read ? undefined : 'action.selected' }}
          >
            <ListItemAvatar><UserAvatar name={n.actorName} src={n.actorAvatar} size={36} /></ListItemAvatar>
            <ListItemText primary={<><strong>{n.actorName}</strong> {describe(n)}</>} secondary={timeAgo(n.createdAt)} />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
