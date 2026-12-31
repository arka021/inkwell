import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Container, Skeleton } from '@mui/material';
import api, { errorMessage } from '../api';
import EmptyState from '../components/EmptyState';
import FeedPostCard from '../components/FeedPostCard';

// One feed post on its own page; notifications link here
export default function FeedPostPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    setPost(null);
    setError('');
    api.get(`/feed/${id}`)
      .then((r) => current && setPost(r.data))
      .catch((err) => current && setError(errorMessage(err, 'Could not load the post')));
    return () => { current = false; };
  }, [id]);

  if (error) {
    return <EmptyState title={error} action={<Button component={Link} to="/feed" variant="contained">Go to newsfeed</Button>} />;
  }
  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      {post
        ? <FeedPostCard key={post._id} post={post} onChange={setPost} onDelete={() => navigate('/feed')} commentsOpen />
        : <Skeleton variant="rounded" height={240} />}
    </Container>
  );
}
