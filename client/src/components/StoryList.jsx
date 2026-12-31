import { useEffect, useState } from 'react';
import { Box, Button, Pagination, Skeleton } from '@mui/material';
import api from '../api';
import EmptyState from './EmptyState';
import StoryCard from './StoryCard';

// One page of stories from the given API path, with page numbers below
export default function StoryList({ path = '/posts', search, tag, author, sort, page, onPage, emptyTitle, emptyText }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    api.get(path, { params: { search, tag, author, sort, page }, signal: controller.signal })
      .then((r) => setData(r.data))
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [path, search, tag, author, sort, page, attempt]);

  if (failed) {
    return (
      <EmptyState
        title="Could not load stories"
        text="Check your connection and try again."
        action={<Button variant="outlined" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}
      />
    );
  }
  if (!data) return [1, 2, 3].map((n) => <Skeleton key={n} variant="rounded" height={190} sx={{ mb: 2 }} />);

  return (
    <>
      {data.posts.length === 0 && <EmptyState title={emptyTitle} text={emptyText} />}
      {data.posts.map((p) => <StoryCard key={p._id} post={p} />)}
      {data.pages > 1 && (
        <Box display="flex" justifyContent="center" mt={3}>
          <Pagination
            count={data.pages}
            page={page}
            onChange={(_, v) => {
              onPage(v);
              window.scrollTo(0, 0);
            }}
          />
        </Box>
      )}
    </>
  );
}
