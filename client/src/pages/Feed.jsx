import { Container, Typography, Alert } from '@mui/material';
import { Link } from 'react-router-dom';
import FeedList from '../components/FeedList';
import { useAuth } from '../context/AuthContext';

// Newsfeed: everyone's posts, newest first
export default function Feed() {
  const { user } = useAuth();

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Typography variant="h4" mb={3}>Newsfeed</Typography>
      {!user && (
        <Alert severity="info" sx={{ mb: 3 }}>
          <Link to="/login">Log in</Link> to post, like and comment.
        </Alert>
      )}
      <FeedList emptyText="No posts yet. Share the first one!" />
    </Container>
  );
}
