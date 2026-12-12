import { useState } from 'react';
import { AppBar, Toolbar, Typography, Button, IconButton, Menu, MenuItem, ListItemIcon, Tooltip } from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import DynamicFeedIcon from '@mui/icons-material/DynamicFeed';
import ArticleIcon from '@mui/icons-material/Article';
import PersonIcon from '@mui/icons-material/Person';
import LogoutIcon from '@mui/icons-material/Logout';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuAnchor, setMenuAnchor] = useState(null);

  const go = (path) => {
    setMenuAnchor(null);
    navigate(path);
  };

  return (
    <AppBar position="sticky" elevation={0} color="inherit" sx={{ borderBottom: 1, borderColor: 'divider' }}>
      <Toolbar>
        <Typography
          variant="h5"
          component={Link}
          to="/"
          sx={{ flexGrow: 1, color: 'primary.main', textDecoration: 'none' }}
        >
          Inkwell
        </Typography>

        <Tooltip title="Stories">
          <IconButton component={Link} to="/" aria-label="Stories">
            <ArticleIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="Newsfeed">
          <IconButton component={Link} to="/feed" aria-label="Newsfeed">
            <DynamicFeedIcon />
          </IconButton>
        </Tooltip>

        {user ? (
          <>
            <Tooltip title="Messages">
              <IconButton component={Link} to="/messages" aria-label="Messages">
                <ChatIcon />
              </IconButton>
            </Tooltip>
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
            <Button component={Link} to="/login" sx={{ ml: 1 }}>Log in</Button>
            <Button component={Link} to="/register" variant="contained" sx={{ ml: 1 }}>
              Sign up
            </Button>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}
