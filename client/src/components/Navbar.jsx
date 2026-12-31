import { useState } from 'react';
import { AppBar, Badge, Toolbar, Typography, Button, IconButton, Menu, MenuItem, ListItemIcon, Tooltip } from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import DynamicFeedIcon from '@mui/icons-material/DynamicFeed';
import ArticleIcon from '@mui/icons-material/Article';
import PersonIcon from '@mui/icons-material/Person';
import DraftsIcon from '@mui/icons-material/EditNoteOutlined';
import BookmarkIcon from '@mui/icons-material/BookmarkBorder';
import GroupIcon from '@mui/icons-material/GroupOutlined';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import DarkModeIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeIcon from '@mui/icons-material/LightModeOutlined';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useColorMode } from '../context/ColorModeContext';
import { useSocket } from '../context/SocketContext';
import NotificationsMenu from './NotificationsMenu';
import UserAvatar from './UserAvatar';

// Icon link that is highlighted on its own page
function NavIcon({ to, label, children }) {
  return (
    <Tooltip title={label}>
      <IconButton component={NavLink} to={to} end aria-label={label} sx={{ '&.active': { color: 'primary.main', bgcolor: 'action.selected' } }}>
        {children}
      </IconButton>
    </Tooltip>
  );
}

export default function Navbar() {
  const { mode, toggleMode } = useColorMode();
  const { unreadMessages } = useSocket();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuAnchor, setMenuAnchor] = useState(null);

  const go = (path) => {
    setMenuAnchor(null);
    navigate(path);
  };

  return (
    <AppBar position="sticky" elevation={0} color="inherit" sx={{ borderBottom: 1, borderColor: 'divider' }}>
      <Toolbar sx={{ gap: 0.5 }}>
        <Typography
          variant="h5"
          component={Link}
          to="/"
          sx={{ flexGrow: 1, color: 'primary.main', textDecoration: 'none' }}
        >
          Inkwell
        </Typography>

        <NavIcon to="/" label="Stories"><ArticleIcon /></NavIcon>
        <NavIcon to="/feed" label="Newsfeed"><DynamicFeedIcon /></NavIcon>

        {user ? (
          <>
            <NavIcon to="/messages" label={unreadMessages ? `Messages, ${unreadMessages} unread` : 'Messages'}>
              <Badge badgeContent={unreadMessages} color="secondary"><ChatIcon /></Badge>
            </NavIcon>
            <NotificationsMenu />
            <IconButton onClick={(e) => setMenuAnchor(e.currentTarget)} aria-label="Account menu" sx={{ ml: 1 }}>
              <UserAvatar name={user.username} src={user.avatarUrl} size={34} />
            </IconButton>
            <Menu
              anchorEl={menuAnchor}
              open={!!menuAnchor}
              onClose={() => setMenuAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              <MenuItem onClick={() => go('/profile')}>
                <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon>
                My profile
              </MenuItem>
              <MenuItem onClick={() => go('/people')}>
                <ListItemIcon><GroupIcon fontSize="small" /></ListItemIcon>
                Find people
              </MenuItem>
              <MenuItem onClick={() => go('/saved')}>
                <ListItemIcon><BookmarkIcon fontSize="small" /></ListItemIcon>
                Saved stories
              </MenuItem>
              <MenuItem onClick={() => go('/drafts')}>
                <ListItemIcon><DraftsIcon fontSize="small" /></ListItemIcon>
                Drafts
              </MenuItem>
              <MenuItem onClick={() => go('/settings')}>
                <ListItemIcon><SettingsIcon fontSize="small" /></ListItemIcon>
                Settings
              </MenuItem>
              <MenuItem onClick={toggleMode}>
                <ListItemIcon>{mode === 'dark' ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}</ListItemIcon>
                {mode === 'dark' ? 'Light mode' : 'Dark mode'}
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  logout();
                  navigate('/login');
                }}
              >
                <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                Log out
              </MenuItem>
            </Menu>
          </>
        ) : (
          <>
            <Tooltip title={mode === 'dark' ? 'Light mode' : 'Dark mode'}>
              <IconButton onClick={toggleMode} aria-label={mode === 'dark' ? 'Light mode' : 'Dark mode'}>
                {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
              </IconButton>
            </Tooltip>
            <Button component={Link} to="/login" sx={{ ml: 1 }}>Log in</Button>
            <Button component={Link} to="/register" variant="contained" sx={{ ml: 1, display: { xs: 'none', sm: 'inline-flex' } }}>
              Sign up
            </Button>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}
