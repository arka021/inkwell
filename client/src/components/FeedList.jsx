import { useEffect, useState } from 'react';
import { Typography, Button, Box, CircularProgress } from '@mui/material';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import PostComposer from './PostComposer';
import FeedPostCard from './FeedPostCard';

// Feed posts, newest first, with "Load more". Pass authorId to show one person's posts.
export default function FeedList({ authorId, showComposer = true, emptyText = 'No posts yet.' }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = async (p) => {
    setLoading(true);
    try {
      const { data } = await api.get('/feed', { params: { page: p, author: authorId } });
      setPosts((prev) => (p === 1 ? data.posts : [...prev, ...data.posts.filter((n) => !prev.some((o) => o._id === n._id))]));
      setPages(data.pages);
      setPage(p);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPosts([]);
    load(1);
  }, [authorId]);

  const replace = (updated) => setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
  const remove = (id) => setPosts((prev) => prev.filter((p) => p._id !== id));

  return (
    <>
      {showComposer && user && <PostComposer onPosted={(p) => setPosts((prev) => [p, ...prev])} />}

      {!loading && posts.length === 0 && <Typography color="text.secondary">{emptyText}</Typography>}

      {posts.map((p) => (
        <FeedPostCard key={p._id} post={p} onChange={replace} onDelete={remove} />
      ))}

      <Box display="flex" justifyContent="center" my={2}>
        {loading ? (
          <CircularProgress size={28} />
        ) : (
          page < pages && <Button onClick={() => load(page + 1)}>Load more</Button>
        )}
      </Box>
    </>
  );
}
