import { useEffect, useRef, useState } from 'react';
import { Button, Box, CircularProgress } from '@mui/material';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import PostComposer from './PostComposer';
import FeedPostCard from './FeedPostCard';
import EmptyState from './EmptyState';

// Feed posts, newest first, with "Load more". Pass authorId for one person's posts, or following for people you follow.
export default function FeedList({ authorId, following = false, showComposer = true, emptyText = 'No posts yet.' }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const load = async (p) => {
    const request = ++latest.current; // ignore replies for a profile we already left
    setLoading(true);
    setFailed(false);
    try {
      const { data } = await api.get('/feed', { params: { page: p, author: authorId, following: following ? 1 : undefined } });
      if (request !== latest.current) return;
      setPosts((prev) => (p === 1 ? data.posts : [...prev, ...data.posts.filter((n) => !prev.some((o) => o._id === n._id))]));
      setPages(data.pages);
      setPage(p);
    } catch {
      if (request === latest.current) setFailed(true);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  };

  useEffect(() => {
    setPosts([]);
    load(1);
  }, [authorId, following]);

  const replace = (updated) => setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
  const remove = (id) => setPosts((prev) => prev.filter((p) => p._id !== id));

  return (
    <>
      {showComposer && user && <PostComposer onPosted={(p) => setPosts((prev) => [p, ...prev])} />}

      {!loading && !failed && posts.length === 0 && <EmptyState title={emptyText} />}

      {posts.map((p) => (
        <FeedPostCard key={p._id} post={p} onChange={replace} onDelete={remove} />
      ))}

      {failed && (
        <EmptyState
          title="Could not load posts"
          action={<Button variant="outlined" onClick={() => load(posts.length ? page + 1 : 1)}>Try again</Button>}
        />
      )}

      <Box display="flex" justifyContent="center" my={2}>
        {loading ? (
          <CircularProgress size={28} />
        ) : (
          !failed && page < pages && <Button onClick={() => load(page + 1)}>Load more</Button>
        )}
      </Box>
    </>
  );
}
