import { useState } from 'react';
import { Container, Typography, Alert, Button, Stack, Tab, Tabs } from '@mui/material';
import { Link } from 'react-router-dom';
import FeedList from '../components/FeedList';
import { useAuth } from '../context/AuthContext';

// Newsfeed, newest first: everyone's posts, or only people you follow
export default function Feed() {
  const { user } = useAuth();
  const [tab, setTab] = useState('all');
  const following = !!user && tab === 'following';

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h4" component="h1">Newsfeed</Typography>
        {user && <Button component={Link} to="/people">Find people</Button>}
      </Stack>
      {user ? (
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
          <Tab value="all" label="Everyone" />
          <Tab value="following" label="Following" />
        </Tabs>
      ) : (
        <Alert severity="info" sx={{ mb: 3 }}>
          <Link to="/login" state={{ from: '/feed' }}>Log in</Link> to post, like and comment.
        </Alert>
      )}
      <FeedList
        following={following}
        emptyText={following ? 'No posts here yet. Use Find people to follow someone.' : 'No posts yet. Share the first one!'}
      />
    </Container>
  );
}
