import { AppBar, Toolbar, Typography, Button, IconButton } from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import LogoutIcon from '@mui/icons-material/Logout';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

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

        {user ? (
          <>
            <IconButton component={Link} to="/messages" aria-label="Messages">
              <ChatIcon />
            </IconButton>
            <Button
              startIcon={<LogoutIcon />}
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              Log out
            </Button>
          </>
        ) : (
          <>
            <Button component={Link} to="/login">Log in</Button>
            <Button component={Link} to="/register" variant="contained" sx={{ ml: 1 }}>
              Sign up
            </Button>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}
